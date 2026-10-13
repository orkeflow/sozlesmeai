# Kira sözleşmesi — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir. `##` başlığı madde anahtarıdır; mevcut bir maddeyle
eşleşmeyen bölümler çıktıda "Eklenmesi önerilen maddeler" altında toplanır.

2026-10-14 triyajı: 2026-09-18 tarihli altı önerinin beşi (`rent`, `deposit`, `term`,
`increase`, `payment`) 2026-10-06 sürüm 2 düzeltmesiyle karşılandı ve bu dosyadan
çıkarıldı; gerekçeleri ve karar tablosu `docs/legal/2026-10-13-uyum-raporu.md` §5'te,
eski metinleri git geçmişinde. Açık kalan tek öneri aşağıda.

## subject
### Proposal
İşbu sözleşmenin konusu, aşağıda adresi ve niteliği belirtilen taşınmazın Kiraya Veren tarafından Kiracı'ya kiralanmasıdır.

Taşınmazın adresi: {{propertyAddress}}
Taşınmazın niteliği: {{propertyType}}
Kullanım amacı: {{usagePurpose}}

Kiracı, taşınmazı yukarıda belirtilen kullanım amacına uygun olarak kullanır; kullanım amacını Kiraya Veren'in yazılı rızası olmadan değiştiremez.

### Rationale
Still valid from 2026-09-18 (priority `orta`). The shipped sentence "Kiracı, taşınmazı sözleşmede öngörülen kullanım amacı dışında kullanamaz" refers to a purpose the document never states — no field or sentence records it — so the obligation it imposes cannot be applied. The `rent` article meanwhile says the contract "konut ve çatılı işyeri kiraları için düzenlenmiştir" without recording which of the two it is.

Option A (this text): two new template fields, no migration (the `subject` key exists).
- `propertyType`: required select — `konut` / `çatılı işyeri`. Not "diğer": the template's `deposit`, `term` and `payment` articles state TBK 339 ff. rules (TBK 342, 346, 347 — verified 2026-10-14) that apply only to these two categories.
- `usagePurpose`: required text.
Both need labels in `messages/tr.json` (`items.rental.fields.*`).

TBK 339 (verified 2026-10-14) also excludes immovables dedicated by nature to temporary use and let for six months or less. A one-line form hint, not contract text, is enough for that.

Option B, if no field is added — an existing-article copy edit only. Replace the last sentence with:
"Kiracı, taşınmazı konut veya çatılı işyeri olarak kiralama amacına uygun kullanır; kullanım amacını Kiraya Veren'in yazılı rızası olmadan değiştiremez."
It removes the dangling reference but still does not record which category applies.
