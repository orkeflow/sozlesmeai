# Hazır Şablonlar

Ürünün hazır şablonlarının okunabilir hâli. Madde metinleri
`src/lib/contracts/templates/` altındaki TS kayıt defterinden üretilir;
revizyon önerileri `_oneriler/` altında elle yazılır ve üretim sırasında
ilgili maddenin altına yerleştirilir. Böylece metnin ikinci bir kopyası
elle tutulmuyor — şablon değişince bu klasör yeniden üretilir.

> Üretilmiş dosyaları elle düzenlemeyin. Yenilemek için: `npm run export:templates`

## Üretilen dosyalar

| Dosya | Şablon | Tür | Kaynak |
| --- | --- | --- | --- |
| `Hazır Sözleşmeler/is-sozlesmesi.tr.md` | İş sözleşmesi | sözleşme | `employment.ts` |
| `Hazır Sözleşmeler/is-sozlesmesi.en.md` | Employment agreement | sözleşme | `employment.ts` |
| `Hazır Sözleşmeler/gizlilik-sozlesmesi-nda.tr.md` | Gizlilik sözleşmesi (NDA) | sözleşme | `nda.ts` |
| `Hazır Sözleşmeler/gizlilik-sozlesmesi-nda.en.md` | Non-disclosure agreement (NDA) | sözleşme | `nda.ts` |
| `Hazır Sözleşmeler/kira-sozlesmesi.tr.md` | Kira sözleşmesi | sözleşme | `rental.ts` |
| `Hazır Sözleşmeler/kira-sozlesmesi.en.md` | Lease agreement | sözleşme | `rental.ts` |
| `Hazır Dilekçeler/istifa-dilekcesi.tr.md` | İstifa dilekçesi | dilekçe | `resignation.ts` |
| `Hazır Dilekçeler/istifa-dilekcesi.en.md` | Resignation letter | dilekçe | `resignation.ts` |
| `Hazır Sözleşmeler/hizmet-sozlesmesi.tr.md` | Hizmet sözleşmesi | sözleşme | `service.ts` |
| `Hazır Sözleşmeler/hizmet-sozlesmesi.en.md` | Service agreement | sözleşme | `service.ts` |

## Elle yazılan taslaklar

Bu belgeler **üründe yoktur**: denetimde önerilen, henüz uygulanmamış
taslaklardır. Üretilmezler; script bunlara dokunmaz.

| Dosya | Klasör |
| --- | --- |
| `taslak-alacak-temerrut-ihtarnamesi.tr.md` | Hazır Dilekçeler |
| `taslak-hakli-nedenle-fesih.tr.md` | Hazır Dilekçeler |
| `taslak-kira-odeme-ihtarnamesi.tr.md` | Hazır Dilekçeler |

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
