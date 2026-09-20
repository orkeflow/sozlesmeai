-- ÜRÜN KARARI (2026-09-20) — TEK FİYAT. İki katmanlı model kaldırılıyor.
--
--   Her sözleşmenin PDF'i → pdf_generate, 5 kredi (liste fiyatı $4.99)
--
-- 20260915110000'in kurduğu ayrım (AI 10 kredi / şablon 3 kredi) yalnızca bir etiket
-- farkı değildi: şablon katmanı AI ÖZELLİKLERİNİ KAPSAMIYORDU ve bu kural üç yerde
-- birden zorlanıyordu (beş rotada 403, istemcide gizlenen düğmeler, ve aşağıdaki
-- create_contract_version reddi). Tek fiyatta ayrımın taşıyacak bir anlamı kalmıyor;
-- AI her sözleşmede açılıyor ve üç kapı da kalkıyor.
--
-- Kendiliğinden kapanan iki açık madde: kopyala-yapıştır arbitrajı (AI ile yaz, PDF
-- alma, metni şablon-origin bir sözleşmeye yapıştır, ucuz öde) ve katmanlar arası
-- yükseltme yolunun yokluğu. İkisi de "iki fiyat" olduğu için vardı.
--
-- Para birimi ve tutar BURADA YOK: Creem ürününde yaşıyor. Bu tablo yalnızca "kaç
-- birim" diyor — 20260907160000'in doktrini korunuyor.

-- ── 1) Tek işlem kodu geri geliyor ────────────────────────────────────────
-- Ad bilerek eski ad: credit_ledger.reason bir FK değil, düz metin; KNOWN_REASON_KEYS
-- ve messages/*.json bu anahtarı 20260915110000'den beri SAKLIYORDU. Canlı defterde
-- pdf_generate_ai / pdf_generate_template sebepli HİÇ satır yok (hiç PDF üretilmedi),
-- yani yeni bir ad uydurmanın tek kazancı ikinci bir etiket olurdu.
--
-- per_contract_limit null: PDF zaten sözleşme başına BİR kez ücretlendiriliyor
-- (pdf/route.ts'in sabit pdf:<contract_id> idempotency anahtarı + consume_credits'in
-- kısa devresi). Sınır oraya gerekmez.
insert into public.operation_costs (operation, credits, is_placeholder, per_contract_limit)
values ('pdf_generate', 5, false, null)
on conflict (operation) do update
  set credits = excluded.credits,
      is_placeholder = excluded.is_placeholder,
      per_contract_limit = excluded.per_contract_limit;

-- ── 2) İki katmanlı satırlar SİLİNİYOR ────────────────────────────────────
-- Bırakmak DAHA tehlikeli olurdu: güncellenmeyi unutulmuş bir çağrı sessizce 10 ya da
-- 3 krediye geçerdi. Silince can_afford false döner (exists koruması, 20260915110000)
-- ve consume_credits 'unknown_operation' (22023) atar — fail closed. Bu yüzden bu
-- migration ile uygulama deploy'unun SIRASI önemsiz: her iki yönde de kapı kapalı
-- tarafa düşüyor, yanlış ücretlendirme penceresi yok.
delete from public.operation_costs
where operation in ('pdf_generate_ai', 'pdf_generate_template');

-- ── 3) create_contract_version'daki AI reddi kaldırılıyor ─────────────────
-- 20260915110000'in 4) adımı, şablon-origin bir sözleşmeye 'manual' dışı bir kaynakla
-- sürüm yazılmasını 'ai_not_available' ile reddediyordu. Tek fiyatta yasaklanacak bir
-- şey yok: her sözleşme AI ile düzenlenebilir.
--
-- Gövde 20260915110000 ile BİREBİR aynı, eksi v_origin değişkeni, c.origin seçimi ve
-- raise bloğu. cv. nitelemesi (42702 tuzağı, 20260911150000) ve OUT adları KORUNUYOR —
-- PostgREST yanıt şekli ve createContractVersionResultSchema onlara bağlı.
create or replace function public.create_contract_version(
  p_contract_id     uuid,
  p_sections        jsonb,
  p_source          public.contract_version_source,
  p_idempotency_key text default null
)
returns table (version_id uuid, version_no integer, balance integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_next    integer;
  v_balance integer;
  v_id      uuid;
begin
  select c.workspace_id into v_workspace_id
  from public.contracts c where c.id = p_contract_id for update;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if private.current_workspace_role(v_workspace_id) not in ('admin', 'editor') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select coalesce(max(cv.version_no), 0) + 1 into v_next
  from public.contract_versions cv where cv.contract_id = p_contract_id;

  v_balance := public.consume_credits(
    v_workspace_id,
    case when p_source = 'manual' then 'manual_edit'
         when v_next = 1          then 'draft_generate'
         else 'ai_edit' end,
    p_contract_id,
    p_idempotency_key);

  insert into public.contract_versions
    (contract_id, version_no, sections, source, created_by)
  values (p_contract_id, v_next, p_sections, p_source, (select auth.uid()))
  returning id into v_id;

  update public.contracts set current_version_id = v_id where id = p_contract_id;

  return query select v_id, v_next, v_balance;
end $$;

revoke execute on function public.create_contract_version(uuid, jsonb, public.contract_version_source, text)
  from public, anon;
grant execute on function public.create_contract_version(uuid, jsonb, public.contract_version_source, text)
  to authenticated;

-- ── 4) contracts.origin KALIYOR, anlamı daralıyor ─────────────────────────
-- Kolon artık ne fiyat ne de yetki belirliyor; yalnızca sözleşmenin HANGİ YOLDAN
-- doğduğunun kaydı. Düşürülmüyor çünkü 20260915100000'in geri doldurma sezgisi bir
-- daha üretilemez ve köken bilgisi contract_versions.source'tan türetilemiyor.
-- contracts_immutable_origin tetikleyicisi de duruyor: artık bir fiyat teminatı değil,
-- bu kaydın değişmezliği (contracts_update her admin/editor'e tüm kolonları açıyor).
comment on column public.contracts.origin is
  'Sözleşmenin doğuş yolu: ai = sohbet/görüşme ile, template = hazır şablondan. '
  '2026-09-20''den beri YALNIZCA KAYIT: fiyat tek (pdf_generate) ve AI her iki yolda '
  'da açık. Oluşturmada yazılır, sonra DEĞİŞMEZ (contracts_immutable_origin).';

-- NOT: kayıt hediyesinin 3'ten 5'e çıkması BU DOSYADA DEĞİL. Ayrı migration
-- (20260920110000_signup_grant_five_credits.sql), çünkü fiyat değişikliğinin aksine o
-- GERİ ALINAMAZ (credit_ledger append-only) — 20260915110000'in sonundaki ayrım.
