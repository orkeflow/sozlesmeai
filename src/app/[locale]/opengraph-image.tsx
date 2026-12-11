import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";

/**
 * Sosyal paylaşım görseli — WhatsApp, LinkedIn, X ve Slack önizlemeleri.
 *
 * design.md §1: `ink-950` zemin, tek kırmızı vurgu, gradyan/neon/parlama yok.
 *
 * ⚠️ `ImageResponse` TAM BİR TARAYICI DEĞİL (satori): yalnızca flexbox
 * çalışır — `display: grid` sessizce bozulur — ve birden fazla çocuğu olan
 * her elemanın açık `display: "flex"`i olmalı. Toplam bütçe 500KB (JSX + CSS
 * + font + görsel), bu yüzden font `latin-ext` alt kümesinden okunuyor.
 *
 * FONT: `.woff`, `.woff2` DEĞİL — satori woff2 desteklemiyor. Fontsource
 * harfleri İKİ alt kümeye bölüyor: ASCII + ö/ü/ç `latin`de, ş/ğ/ı/İ
 * `latin-ext`te. Yalnızca `latin-ext` yüklendiğinde (2026-12-11'e kadar)
 * ASCII harfler sistem yedeğine düşüyordu — canlıda wordmark karışık fontla,
 * dev'de kutu (tofu) olarak basılıyordu. İkisi aynı ad altında yüklenir;
 * satori glifi bulduğu ilk fonttan alır. Okuma deseni `src/lib/pdf/fonts.ts`
 * ile aynı: çalışma anında `node_modules`tan, modül kapsamında bir kez.
 */

export const alt = "SözleşmeAI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Derleme anında önceden üretilsin diye. Önceden üretilirse font ISTEK
 * ANINDA değil DERLEME ANINDA okunur ve `outputFileTracingIncludes`
 * gerekmez — yine de orada bir giriş duruyor, çünkü bu rotanın dinamiğe
 * düşmesi sessizce olur ve o an font bulunamazdı.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const headingFont = await readFile(
  join(process.cwd(), "node_modules/@fontsource/inter-tight/files/inter-tight-latin-700-normal.woff"),
);
const headingFontExt = await readFile(
  join(process.cwd(), "node_modules/@fontsource/inter-tight/files/inter-tight-latin-ext-700-normal.woff"),
);

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  // BrandLockup ile aynı bölme: ad "AI" ile bitiyorsa ek kırmızı basılır.
  const brand = tNav("brand");
  const brandAccent = brand.length > 2 && brand.endsWith("AI") ? "AI" : "";
  const brandBase = brandAccent ? brand.slice(0, -2) : brand;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0d0d0f",
          padding: 80,
          fontFamily: "Inter Tight",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {/*
            Marka işareti — logo-mark.tsx ile aynı path, currentColor yerine
            sabit. Oranlar BrandLockup ile aynı: yazı 40 px → işaret 1.28em
            (51 px yükseklik, 315:269), boşluk 0.32em (13 px), harf aralığı
            -0.02em, "AI" brand-ai #DC2626.
          */}
          <svg width="60" height="51" viewBox="0 0 315 269" fill="#faf9f7">
            <path d="M139 90L196 90L261 137L315 179L191 269L0 269L66 218L193 218L240 182L126 100L139 90Z M135 0L299 0L237 48L150 48L81 99L194 178L179 190L123 189L0 100L135 0Z" />
          </svg>
          <div style={{ display: "flex", marginLeft: 13, fontSize: 40, color: "#faf9f7", letterSpacing: -0.8 }}>
            {brandBase}
            {brandAccent ? <span style={{ color: "#dc2626" }}>{brandAccent}</span> : null}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ width: 72, height: 6, backgroundColor: "#d83a3a", marginBottom: 32 }} />
          <div style={{ fontSize: 60, lineHeight: 1.15, color: "#faf9f7", letterSpacing: -1.5 }}>
            {t("title")}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter Tight", data: headingFont, style: "normal", weight: 700 },
        { name: "Inter Tight", data: headingFontExt, style: "normal", weight: 700 },
      ],
    },
  );
}
