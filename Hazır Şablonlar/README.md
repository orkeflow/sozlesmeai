# Hazır Şablonlar

Ürünün hazır şablonlarının okunabilir hâli. Madde metinleri
`src/lib/contracts/templates/` altındaki TS kayıt defterinden üretilir;
revizyon önerileri `_oneriler/` altında elle yazılır ve üretim sırasında
ilgili maddenin altına yerleştirilir. Böylece metnin ikinci bir kopyası
elle tutulmuyor — şablon değişince bu klasör yeniden üretilir.

> Üretilmiş dosyaları elle düzenlemeyin. Yenilemek için: `npm run export:templates`

## Üretilen dosyalar

| Dosya | Şablon | Kaynak |
| --- | --- | --- |
| `Hazır Sözleşmeler/is-sozlesmesi.tr.md` | İş sözleşmesi | `employment.ts` |
| `Hazır Sözleşmeler/is-sozlesmesi.en.md` | Employment agreement | `employment.ts` |
| `Hazır Sözleşmeler/gizlilik-sozlesmesi-nda.tr.md` | Gizlilik sözleşmesi (NDA) | `nda.ts` |
| `Hazır Sözleşmeler/gizlilik-sozlesmesi-nda.en.md` | Non-disclosure agreement (NDA) | `nda.ts` |
| `Hazır Sözleşmeler/kira-sozlesmesi.tr.md` | Kira sözleşmesi | `rental.ts` |
| `Hazır Sözleşmeler/kira-sozlesmesi.en.md` | Lease agreement | `rental.ts` |
| `Hazır Sözleşmeler/hizmet-sozlesmesi.tr.md` | Hizmet sözleşmesi | `service.ts` |
| `Hazır Sözleşmeler/hizmet-sozlesmesi.en.md` | Service agreement | `service.ts` |

## Revizyon önerisi yazmak

`_oneriler/<şablon id>.<tr|en>.md` dosyasında, madde anahtarı başına:

```markdown
## deposit
### Öneri
Önerilen madde metni...

### Gerekçe
Kısa hukuki not.
```

Mevcut bir madde anahtarıyla eşleşmeyen bölümler, çıktıda
"Eklenmesi önerilen maddeler" başlığı altında toplanır.
