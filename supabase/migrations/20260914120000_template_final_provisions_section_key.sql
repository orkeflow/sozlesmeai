-- Kapanış maddesi anahtarını `contract_types.section_keys`e ekler.
--
-- NEDEN: 20260914'te beş hazır şablonun tamamına bir kapanış maddesi eklendi
-- (nüsha sayısı, teslim, uygulanacak hukuk). `section_keys` "AI'a önerilen
-- bölüm iskeleti"dir ve şablon madde anahtarlarıyla BİREBİR tutulur
-- (20260912100000'daki gerekçe); güncellenmezse `/suggest` ve taslak motoru
-- bu maddeyi bilmez ve aynı işi gören PARALEL bir anahtar icat eder
-- ("kapanis", "closing", "final"…), sonra da "eksik madde" diye önerir.
--
-- İki farklı anahtar, çünkü iki farklı belge: `resignation` tek taraflı bir
-- BEYAN (birinci tekil şahıs, "…talep ederim"), sözleşme değil. Oraya
-- "taraflarca imzalanmıştır" yazmak olgusal olarak yanlış olurdu; onun
-- karşılığı `delivery_receipt` — dilekçenin işverene teslim edildiğini ve
-- imzalı nüshanın işçide kaldığını kaydeder.
--
-- `freelance` da alıyor: hazır şablonu yok ama `/suggest` ve `/draft` aynı
-- prompt yolunu paylaşıyor, kolonun var oluş sebebi de tam olarak bu.
--
-- Tekrar çalıştırılabilir: `where not (... = any(section_keys))`.

update public.contract_types
   set section_keys = array_append(section_keys, 'final_provisions')
 where code in ('service', 'nda', 'freelance', 'rental', 'employment')
   and not ('final_provisions' = any(section_keys));

update public.contract_types
   set section_keys = array_append(section_keys, 'delivery_receipt')
 where code = 'resignation'
   and not ('delivery_receipt' = any(section_keys));
