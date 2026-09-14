-- Şekil şartı — sözleşme türünün geçerlilik için gerektirdiği form.
--
-- NEDEN: Türk hukukunda kural şekil serbestisidir (TBK m.12), yani ürünün
-- ürettiği PDF imzalandığında ZATEN geçerli bir sözleşmedir. Belgedeki
-- "geçerlilik garantisi değildir" uyarısı bunu yalanlamıyor, yalnızca garanti
-- vermiyor. Asıl risk kuralın İSTİSNASINDA: bazı sözleşmeler adi yazılı
-- şekilde yapılırsa KESİN HÜKÜMSÜZDÜR (taşınmaz satışı tapuda resmî senetle,
-- araç satışı ve limited pay devri noterde, kefalet ise kefilin el yazısıyla).
-- Bugüne dek ürün bu durumda kullanıcıya HİÇBİR ŞEY söylemiyordu ve bu
-- türler sözlükte yok olduğu için AI da onları sınıflandıramıyordu.
--
-- KURAL: bu bir garanti değil, OLGUSAL bilgidir. "Şu şekilde yapılmazsa
-- geçersizdir" demek, "bizim ürettiğimiz geçerlidir" demek DEĞİLDİR —
-- design.md §1 ve PRD FR-07 aynen duruyor, mevcut uyarı kaldırılmıyor,
-- yanına türe özgü şekil notu ekleniyor.
--
-- NEDEN VERİ, NEDEN KOD DEĞİL: şekil şartı mevzuata bağlı bir politika ve
-- mevzuat değişiyor. `operation_costs.per_contract_limit` ile (20260913170000)
-- aynı gerekçe: politikayı satır olarak tutmak, değişikliği bir migration
-- yapar; TS'e kopyalamak ise deploy'a bağlar ve iki kaynak arasında sessiz
-- bir sapma yaratır (bkz. `contract-tools.ts`in üç koda takılı kalmış
-- enum'u — "H7").

-- ── 1) Şekil şartı kolonu ─────────────────────────────────────────────────
--
-- Varsayılan `simple_written`: mevcut altı türün beşi için doğru cevap bu ve
-- yeni bir tür eklenirken en güvenli varsayım "özel şekil şartı yok"tur —
-- yanlış yönde hata yapmaz, yalnızca sessiz kalır.

alter table public.contract_types
  add column form_requirement text not null default 'simple_written'
  check (form_requirement in (
    'simple_written',      -- özel şekil şartı yok; imzalı yazılı nüsha yeterli
    'written_mandatory',   -- yazılı şekil zorunlu, sözlü sözleşme geçersiz
    'notarized',           -- noterde düzenlenmelidir
    'official_deed',       -- resmî senet (tapu müdürlüğü) şarttır
    'handwritten_surety'   -- kefilin EL YAZISIYLA yazması gereken unsurlar var
  ));

comment on column public.contract_types.form_requirement is
  'Geçerlilik için aranan şekil. simple_written = özel şekil şartı yok (TBK m.12). Diğerleri: ilgili şekilde yapılmazsa sözleşme kesin hükümsüzdür. Uyarı metni değil POLİTİKA — arayüz metni messages/*.json içinde.';

-- ── 2) Mevcut altı türün backfill'i ───────────────────────────────────────
--
-- employment TEK İSTİSNA: İş K. m.8/2 uyarınca süresi bir yıl ve daha fazla
-- olan iş sözleşmesi yazılı yapılmalıdır. Bu, ürünün ürettiği belgenin
-- KARŞILADIĞI bir şart — yani buradaki mesaj uyarı değil teyittir: "ıslak
-- imzalı yazılı nüsha şart, sözlü anlaşma yetmez".
--
-- rental BİLEREK simple_written: konut/çatılı işyeri kirası adi yazılı
-- şekilde geçerlidir. Tahliye taahhüdünün (TBK m.352) ayrı ve teslimden
-- SONRA tarihli olması gerektiği ayrı bir konudur ve bu şablonun kapsamında
-- değildir — o yüzden buraya bir şekil şartı olarak yazılmadı.

update public.contract_types set form_requirement = 'written_mandatory' where code = 'employment';
update public.contract_types set form_requirement = 'simple_written'
  where code in ('service', 'nda', 'freelance', 'rental', 'resignation');

-- ── 3) Şekle bağlı türler ─────────────────────────────────────────────────
--
-- Bu dört kodun HAZIR ŞABLONU YOK ve olmayacak: amaç o sözleşmeyi üretmek
-- değil, kullanıcıyı doğru mercie yönlendirmek. Sözlükte durmalarının tek
-- sebebi, AI'ın ihtiyacı sınıflandırıp uyarıyı tetikleyebilmesi
-- (`propose_contract_type`). section_keys yine de dolduruluyor: kolon NOT NULL
-- ve kullanıcı ısrar edip taslak yazdırırsa madde iskeleti tutarlı olsun.

alter table public.contract_types
  drop constraint if exists contract_types_code_check;

alter table public.contract_types
  add constraint contract_types_code_check
  check (code in (
    'service', 'nda', 'freelance', 'rental', 'employment', 'resignation',
    'real_estate_sale', 'vehicle_sale', 'surety', 'limited_share_transfer'
  ));

insert into public.contract_types (code, name_key, section_keys, form_requirement) values
  -- Taşınmaz satışı — TBK m.237: resmî şekilde yapılmadıkça geçerli değildir.
  -- Tapu müdürlüğünde düzenlenen resmî senet şarttır; harici satış sözleşmesi
  -- mülkiyeti geçirmez.
  ('real_estate_sale', 'dashboard.newContract.types.real_estate_sale',
    array['parties','property','price','payment','delivery','encumbrances','costs','special_terms'],
    'official_deed'),
  -- Araç satışı — 2918 SK m.20/d: noterde yapılmayan devir geçersizdir.
  ('vehicle_sale', 'dashboard.newContract.types.vehicle_sale',
    array['parties','vehicle','price','payment','delivery','defects','costs','special_terms'],
    'notarized'),
  -- Kefalet — TBK m.583: kefalet sözleşmesi yazılı şekilde yapılmadıkça ve
  -- kefilin sorumlu olacağı azami miktar ile kefalet tarihi EL YAZISIYLA
  -- belirtilmedikçe geçerli değildir; müteselsil kefalette o ibare de
  -- kefilin el yazısıyla yazılmalıdır. Bir PDF bunu üretemez.
  --
  -- TBK m.584 (eşin yazılı rızası) da section_keys'te: pratikte kefaleti
  -- m.583'ten DAHA SIK geçersiz kılan sebep budur, uyarı metni onu da
  -- saymak zorunda.
  ('surety', 'dashboard.newContract.types.surety',
    array['parties','principal_debt','surety_amount','surety_type','spousal_consent','term','special_terms'],
    'handwritten_surety'),
  -- Limited şirket pay devri — TTK m.595: yazılı şekil + imzaların noterce
  -- ONAYLANMASI (düzenleme değil) + genel kurul onayı. Kod bilerek
  -- `limited_share_transfer`: anonim şirkette pay devri noter şartına TABİ
  -- DEĞİL, dolayısıyla jenerik bir `share_transfer` kodu tek bir
  -- form_requirement ile nüfusun yarısına yanlış cevap verirdi.
  ('limited_share_transfer', 'dashboard.newContract.types.limited_share_transfer',
    array['parties','company','shares','price','payment','approvals','warranties','special_terms'],
    'notarized')
on conflict (code) do nothing;
