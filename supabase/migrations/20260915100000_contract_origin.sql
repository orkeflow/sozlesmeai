-- ÜRÜN KARARI (2026-09-15): tek fiyat yerine İKİ fiyat. Sözleşmenin hangi
-- üründen doğduğu artık bir FİYAT belirliyor:
--   ai       → PDF 10 kredi, AI özellikleri açık
--   template → PDF  3 kredi, AI özellikleri KAPALI
--
-- NEDEN YENİ KOLON — bu bilgiyi türetmenin güvenilir yolu yok:
--   • contract_versions.source = 'manual' hem şablonu HEM elle düzenlemeyi
--     gösteriyor (actions/templates.ts 'manual' yazıyor), ayırt etmiyor.
--   • contract_interviews satırı AI yolunda atılıyor ama HATASI YUTULUYOR
--     (actions/contracts.ts), yani yokluğu kanıt değil; ayrıca görüşme
--     motorundan (2026-09-14) önceki hiçbir sözleşmede satır yok.
--   • credit_ledger.reason = 'draft_generate' bir append-only defterden
--     yapılan ikinci bir sorgu olurdu ve yine türetilmiş kalırdı.
-- Bir fiyat türetilmiş bir sinyale bağlanamaz.

-- ── 1) Kolon ──────────────────────────────────────────────────────────────
-- ENUM DEĞİL, text + CHECK. Postgres enum'undan değer SİLİNEMEZ — bu yüzden
-- activity_kind.plan_changed ölü bir değer olarak duruyor (20260910120000).
-- Üçüncü bir katman ihtimali varken aynı tuzağa girilmiyor; projenin daha
-- yeni emsali de bu yönde (contract_types.form_requirement bir CHECK).
--
-- default 'ai' BİLEREK PAHALI TARAF: bir gün yeni bir oluşturma yolu origin
-- yazmayı unutursa sonuç "fazla ücret + AI açık" olur (görünür ürün hatası),
-- "az ücret + AI açık" (sessiz gelir kaybı) değil.
alter table public.contracts
  add column origin text not null default 'ai'
    check (origin in ('ai', 'template'));

comment on column public.contracts.origin is
  'Üretim yolu. ai = görüşme/sohbet yolu (PDF pdf_generate_ai, AI açık). '
  'template = şablon galerisi (PDF pdf_generate_template, AI kapalı). '
  'Oluşturmada yazılır, sonra DEĞİŞMEZ (contracts_immutable_origin).';

-- ── 2) Backfill ───────────────────────────────────────────────────────────
-- Üç işaret BİRDEN aranıyor, çünkü tek başına hiçbiri yeterli değil ve
-- yanlış yön ucuz olan: bir AI sözleşmesini yanlışlıkla 'template' yapmak
-- hem gelir kaybı hem de kullanıcının AI'ını elinden almak demek.
--   • görüşme satırı yok       VE
--   • hiç sohbet mesajı yok    VE
--   • v1'in kaynağı 'manual'   (şablon yolu v1'i oluşturma anında HER ZAMAN
--                               yazar, dolayısıyla sürümsüz sözleşme şablon
--                               olamaz)
-- Üçü birden tutmuyorsa satır default 'ai' olarak kalır.
update public.contracts c set origin = 'template'
where not exists (select 1 from public.contract_interviews i where i.contract_id = c.id)
  and not exists (select 1 from public.contract_messages  m where m.contract_id = c.id)
  and exists (select 1 from public.contract_versions v
              where v.contract_id = c.id and v.version_no = 1 and v.source = 'manual');

-- DEFAULT KALIYOR, `drop default` BİLEREK YAZILMADI. İki gerekçe:
--   (a) Dağıtım penceresi: default düşerse bu migration ile actions/*.ts'in
--       `origin` yazan sürümü arasındaki her an sözleşme oluşturmayı 23502
--       ile kırar. Migration önce uygulanır (CLAUDE.md'nin kendi olayı), yani
--       o pencere gerçek.
--   (b) Yön zaten güvenli: origin yazmayı unutan bir kod yolu 'ai'ya düşer —
--       PAHALI taraf, AI açık. Sonuç "fazla ücret" (görünür ürün hatası)
--       olur, "az ücret" (sessiz gelir kaybı) değil.
-- Kodun yine de açıkça yazması beklenir; default bir emniyet ağı, sözleşme değil.

-- ── 3) Değişmezlik — bu GÜVENLİK, hijyen değil ────────────────────────────
-- contracts_update politikası (20260907120300:93-95) her admin/editor'e TÜM
-- kolonları açıyor ve PostgREST üzerinden doğrudan UPDATE mümkün. Trigger
-- olmazsa kullanıcı AI ile sözleşmeyi ürettirir, PDF'ten hemen önce
-- origin='template' yazar ve 10 kredi yerine 3 kredi öder.
--
-- Kalıp tg_contract_shares_immutable_columns'tan (20260908100000:103-121):
-- aynı 'immutable_column' etiketi, aynı 42501. Etiket zaten
-- src/lib/db/errors.ts MESSAGE_ALLOWLIST'te; yeni etiket icat edilmiyor.
create or replace function public.tg_contracts_immutable_origin()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.origin is distinct from old.origin then
    raise exception 'immutable_column' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger contracts_immutable_origin
  before update on public.contracts
  for each row execute function public.tg_contracts_immutable_origin();

-- ── NOT — kapatılMAYAN iki yüzey, bilerek ─────────────────────────────────
-- (a) `origin` INSERT'i istemciden korunmuyor: authenticated'ın contracts
--     üzerinde INSERT grant'i var, PostgREST'ten origin='template' yazılabilir.
--     Bu bir açık DEĞİL — rota kapıları AI'ı origin'e göre reddediyor, yani
--     elle 'template' yazan kullanıcı AI'ı kaybedip ucuz PDF alır: tam olarak
--     şablon katmanının kendisini satın almış olur.
-- (b) Kopyala-yapıştır arbitrajı: AI sözleşmesini ürettirip (PDF almadan,
--     0 kredi) metni 'template' origin'li yeni bir sözleşmeye yapıştırmak
--     (manual_edit, 0 kredi) ve 3 krediye PDF almak mümkün. Kapatmanın tek
--     gerçek yolu ücreti taslak üretimine kaydırmak; 2026-09-15 kararı bunu
--     dışlıyor. CLAUDE.md "Açık maddeler"de kayıtlı.
