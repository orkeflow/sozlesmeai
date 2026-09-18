-- `resignation` sözleşme türünü sözlükten kaldırır.
--
-- NEDEN: ürün dilekçe üretmiyor (2026-09-18 kararı). İstifa belgesi tek
-- taraflı bir DİLEKÇEYDİ; hazır şablonu (src/lib/contracts/templates/resignation.ts),
-- landing'deki dilekçe yol haritası maddesi ve 24 başlıklık kapsam listesi aynı
-- gün silindi. Tür kodu burada kalsaydı `propose_contract_type` ihtiyacı yine
-- `resignation` diye sınıflandırır, ürün de artık üretemeyeceği bir belgeyi
-- vaat etmiş olurdu.
--
-- Bu, 20260912100000 (kodu CHECK'e ekleyen + satırı yazan) ve 20260914100000
-- (CHECK'i on koda genişleten) migration'larının bir kısmını geri alır. O
-- dosyalar DÜZENLENMEZ: uygulanmış bir migration ne yapıldığının kaydıdır,
-- düzeltme yeni bir migration olarak gelir.
--
-- `delivery_receipt` bölüm anahtarı (20260914120000) yalnızca bu satırdaydı;
-- satırla birlikte gider, o migration'a dokunulmaz.
--
-- SESSİZ GEÇME, GÜRÜLTÜ ÇIKAR: `contracts.contract_type` bu tabloya FK
-- (20260907150000:32). Bu türde bir sözleşme varsa DELETE zaten FK ihlaliyle
-- düşerdi; aşağıdaki kontrol bunu okunabilir bir mesaja çevirir — böyle bir
-- satır varsa önce o sözleşmelerin ne olacağına karar verilmelidir.

do $$
begin
  if exists (select 1 from public.contracts where contract_type = 'resignation') then
    raise exception 'resignation türünde sözleşme var: tür kodu kaldırılamaz, önce bu sözleşmeler ele alınmalı';
  end if;
end $$;

delete from public.contract_types where code = 'resignation';

alter table public.contract_types
  drop constraint if exists contract_types_code_check;

alter table public.contract_types
  add constraint contract_types_code_check
  check (code in (
    'service', 'nda', 'freelance', 'rental', 'employment',
    'real_estate_sale', 'vehicle_sale', 'surety', 'limited_share_transfer'
  ));
