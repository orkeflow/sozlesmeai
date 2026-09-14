-- Interview Engine (ai-contract-interview-engine.md) — tek migration, dört iş.
--
-- Spec §27 sekiz tablo öneriyor (contract_sessions, contract_facts,
-- contract_parties, contract_questions, contract_answers, contract_drafts,
-- contract_revisions, contract_events). UYGULANMADI: contract_drafts ve
-- contract_revisions mevcut contract_versions ile örtüşüyor, kalanı da ikinci
-- bir kalıcılık felsefesi + sekiz ayrı RLS seti demek. Bu proje yapılandırılmış
-- bir belgeyi zaten doğrulanmış jsonb olarak tutuyor (contract_versions.sections
-- + src/lib/contracts/schema.ts) ve görüşme state'i aynı kalıba giriyor:
-- tek tablo, tek zod şeması (src/lib/contracts/interview/state.ts).

-- ── 1) Görüşme state'i ──────────────────────────────────────────────────────
-- contract_id BİRİNCİL ANAHTAR: sözleşme başına en fazla bir görüşme, ve
-- oturumun kimliği zaten sözleşmenin kimliği (spec §4'ün `sessionId`i bilerek
-- alınmadı — senkronda tutulacak ikinci bir kimlik).
--
-- `revision` İYİMSER EŞZAMANLILIK içindir ve gerçek bir ihtiyacı karşılıyor:
-- çift gönderim (enter'a iki kez basma, istemci retry'ı, StrictMode) iki turu
-- üst üste bindirir ve son-yazan-kazanır bir cevabın çıkarılmış olgularını
-- kaybedip aynı soruyu tekrar sordurur — yani §3.2'yi, ürünün tek çekirdek
-- vaadini kırar.
--
-- SATIR KİLİDİ (`for update`) ÇÖZÜM DEĞİL: LLM çağrısı read-modify-write'ın
-- TAM ORTASINDA ve 5-30 saniye sürüyor; kilit bir havuz bağlantısını o süre
-- boyunca tutardı. create_contract_version `for update` kullanabiliyor çünkü
-- onun kritik bölümü mikrosaniye.
--
-- applySuggestionAction'ın "sunucuda yeniden oku" kalıbı da çözüm değil: o
-- kalıp öneriler bölüm anahtarına göre ayrık ve upsertSections değişmeli
-- olduğu için işliyor. Görüşme state'i değişmeli değil — yeni state, eskisinden
-- TÜRETİLMİŞ bütünsel bir LLM çıktısı; yazma anında yeniden okumak onu
-- birleştiremez, yalnızca çakışmayı fark edebilir. O yüzden fark ediliyor:
-- rota `where contract_id = ? and revision = ?` ile yazıyor, sıfır satır
-- dönerse 409 stale_state.
create table public.contract_interviews (
  contract_id uuid primary key references public.contracts(id) on delete cascade,
  state       jsonb   not null,
  revision    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.contract_interviews is
  'AI görüşme state''i (spec §4). Şekli src/lib/contracts/interview/state.ts''teki zod şeması belirler; state.v şema sürümüdür.';
comment on column public.contract_interviews.revision is
  'İyimser eşzamanlılık sayacı. Güncelleme where revision = <okunan> ile yapılır; sıfır satır = çakışma (409).';

create trigger touch_contract_interviews
  before update on public.contract_interviews
  for each row execute function public.tg_touch_updated_at();

alter table public.contract_interviews enable row level security;

-- DELETE grant'i YOK: silme yolu contracts FK cascade'i. TRUNCATE de yok —
-- RLS TRUNCATE'i hiç kapsamıyor, tek koruma ayrıcalığın kendisi
-- (20260913180000 ve security_assertions 7. iddia).
grant select, insert, update on public.contract_interviews to authenticated;

create policy contract_interviews_select on public.contract_interviews for select to authenticated
  using (contract_id in (
    select id from public.contracts
    where workspace_id in (select private.workspace_ids_for_current_user())
  ));

create policy contract_interviews_insert on public.contract_interviews for insert to authenticated
  with check (contract_id in (
    select id from public.contracts
    where private.current_workspace_role(workspace_id) in ('admin','editor')
  ));

create policy contract_interviews_update on public.contract_interviews for update to authenticated
  using (contract_id in (
    select id from public.contracts
    where private.current_workspace_role(workspace_id) in ('admin','editor')
  ))
  with check (contract_id in (
    select id from public.contracts
    where private.current_workspace_role(workspace_id) in ('admin','editor')
  ));

-- ── 2) Görüşme turu işlemi ──────────────────────────────────────────────────
-- 0 kredi (ücret PDF'te düşer) ama SINIRLI. Her tur gerçek sağlayıcı token'ı
-- yakıyor ve gelire hiçbir şey eklemiyor; sınırsız bir maliyete karşı hiçbir
-- fiyat etiketi çalışmaz — risk_check/ai_suggest için 20260913170000'de
-- yazılan gerekçenin aynısı.
--
-- İKİ AYRI SAYI, İKİ AYRI İŞ:
--   12 = MAX_INTERVIEW_QUESTIONS (interview/state.ts). ÜRÜN sınırı, yumuşak:
--        spec §15'in "eksikleri özetle, kullanıcıya devam seçeneği sun"
--        davranışını tetikler.
--   14 = buradaki sert emniyet. Defter SORULARI değil TURLARI sayıyor: 1. tur
--        ilk mesajı çıkarıp Q1'i sorar, bir çelişki netleştirmesi fazladan tur
--        harcar, ve kullanıcı "devam" derse birkaç tur daha gelir.
insert into public.operation_costs (operation, credits, is_placeholder, per_contract_limit)
values ('interview_turn', 0, false, 14)
on conflict (operation) do nothing;

-- ── 3) Taslak üretimi sözleşme başına bir kez ───────────────────────────────
-- draft_generate zaten var (20260907160000) ama sınırsızdı. Sınır TAM OTURUYOR:
-- create_contract_version, version_no = 1'i draft_generate'e, sonrasını
-- ai_edit'e eşliyor (20260911150000:70-72) — yani bu işlem sözleşme başına
-- yapısal olarak en fazla bir kez yazılabiliyor ve 1 sınırı "tam sözleşme
-- taslağını bir kez ürettirebilirsin" demek.
--
-- NEDEN ŞİMDİ: taslak motoru Anthropic/claude-opus-5 üzerinde çalışacak
-- (çağrı başına ~₺13). Bu sınır olmadan bir "yeniden üret" düğmesi, ai_edit
-- (sınırsız) adı altında sınırsız opus harcaması olurdu.
update public.operation_costs
   set per_contract_limit = 1
 where operation = 'draft_generate';

-- ── 4) Telemetri iki yeni görevi tanısın ────────────────────────────────────
-- LlmTask birleşimi (src/lib/ai/provider/index.ts) ile BİREBİR kalmalı;
-- bu değişmez orada yorumla kayıtlı.
--
-- Bu adım atlanırsa hata SESSİZ olur ve listedeki en sinsi arıza budur:
-- record_llm_usage exception fırlatır, recordLlmUsage onu BİLEREK yutar
-- (telemetri bir sözleşme turunu düşüremez) ve iki en pahalı yolun maliyeti
-- hiçbir yere yazılmaz. Tablo zaten boş olduğu için de kimse fark etmez.
alter table public.llm_usage drop constraint llm_usage_operation_check;

alter table public.llm_usage add constraint llm_usage_operation_check
  check (operation in ('turn', 'review', 'suggest', 'interview', 'draft'));
