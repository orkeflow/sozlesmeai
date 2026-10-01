import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["tr", "en"],
  // Ürünün ana pazarı Türkiye; design.md'deki tüm arayüz metinleri Türkçe yazıldı.
  defaultLocale: "tr",
  // next-intl'in NEXT_LOCALE çerezi varsayılanda oturum çerezi: tarayıcı
  // kapanınca giriş yapmamış ziyaretçinin dil seçimi kayboluyordu. Giriş
  // yapmış kullanıcının seçimi ayrıca `profiles.locale`da (setLocaleAction).
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});

export type AppLocale = (typeof routing.locales)[number];
