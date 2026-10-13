# Gizlilik sözleşmesi (NDA) — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir.

2026-10-14 triyajı: 2026-09-18 tarihli beş önerinin üçü (`confidential_information`,
`remedies`, `return_destruction`) karşılandı ya da gerekçeyle reddedildi ve bu dosyadan
çıkarıldı (karar tablosu `docs/legal/2026-10-13-uyum-raporu.md` §5). Açık kalan ikisi
aşağıda.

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
