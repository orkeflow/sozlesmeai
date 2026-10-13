# Gizlilik sözleşmesi (NDA) — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir.

2026-10-14 triyajı: 2026-09-18 tarihli beş önerinin üçü (`confidential_information`,
`remedies`, `return_destruction`) karşılandı ya da gerekçeyle reddedildi ve bu dosyadan
çıkarıldı (karar tablosu `docs/legal/2026-10-13-uyum-raporu.md` §5). Açık kalan ikisi
aşağıda.

## term
### Proposal
Sözleşme {{effectiveDate}} tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren {{durationYears}} yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz. Bu sürenin dolması, ticari sırların ve kişisel verilerin kanundan doğan korumasını sona erdirmez.

### Rationale
Still valid from 2026-09-18, reworded (priority `düşük`); an existing-article edit.

A fixed contractual period can be read as the end of all protection. The added sentence says only that the contract does not shorten protection that comes from statute. It names no statute: the trade-secret provisions (TTK, TCK) were not verified in this run, so no number is printed. The 2026-09-18 wording ("ilgili mevzuat uyarınca devam eder") asserted a continuing protection without a verified source.

## mutual
### Proposal
Bu sözleşme karşılıklıdır. Taraflardan her biri, diğerine aktardığı bilgiler bakımından Açıklayan Taraf, kendisine aktarılan bilgiler bakımından Alan Taraf sayılır ve bu sözleşmedeki yükümlülükler her iki taraf için de aynen geçerlidir.

### Rationale
Still valid from 2026-09-18, priority `ürün kararı`. It is a new article and needs all three of:
- a new key `mutual` in `contract_types.section_keys` (migration);
- a new field;
- a small code change, because `omitWhenEmpty` cannot test a select value — a one-way/mutual choice needs either an empty-able field or value-based omission in `render.ts`.

The template prints a one-way NDA only, while the AI path already collects `mutual` and `contractDraftingRules('nda')` applies the obligations to both sides when asked.

No legal defect today: a one-way NDA is a valid choice. This is a coverage gap, not a misleading clause.
