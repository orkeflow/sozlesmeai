import type { Metadata } from "next";

/**
 * "Bu sayfayı dizine alma" — oturum arkasındaki ve paylaşım bağlantılı
 * yüzeyler için.
 *
 * `robots.ts`teki `Disallow` ile AYNI ŞEY DEĞİL ve ikisi birden gerekiyor:
 * `Disallow` taramayı engeller ama başka bir sitenin verdiği bağlantı
 * üzerinden Google o adresi yine de dizine alabilir (tarayamadığı için
 * yalnızca başlıkla). `noindex` ise sayfanın kendisinden gelen, "dizine girme"
 * diyen açık talimattır. Kapatılan yüzeylerin en kritiği `/[locale]/s/[token]`:
 * orada gerçek sözleşme metni var.
 *
 * `follow: false` bilinçli: bu sayfalardaki bağlantılar da izlenmesin.
 *
 * ⚠️ SIĞ BİRLEŞTİRME TUZAĞI: Next metadata'yı anahtar bazında DEĞİŞTİRİYOR,
 * derin birleştirmiyor (Next docs, generate-metadata.md "Overwriting fields").
 * Bu sabiti miras alan bir alt sayfa kendi `robots` anahtarını yazarsa burayı
 * TAMAMEN ezer — alt sayfada `robots` tanımlanacaksa bu nesne yayılmalı.
 */
export const NOINDEX: Metadata = {
  robots: { index: false, follow: false },
};
