import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  // `[locale]` segmenti bilinmeyen rotalar için catch-all gibi davranır
  // (ör. /unknown.txt), bu yüzden geçersiz değerler varsayılana düşürülür.
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    // Panodaki tarihler next-intl biçimlendiricisiyle basılıyor; saat dilimi
    // sabit değilse sunucu (UTC) ile tarayıcı farklı gün basabilir.
    timeZone: "Europe/Istanbul",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
