import { getTranslations } from "next-intl/server";

import { JsonLd } from "@/components/seo/json-ld";
import { FAQ_ITEMS } from "@/components/landing/faq-section";
import { AI_DRAFTING_FAQ_ITEMS } from "@/components/commercial/ai-drafting-faq";
import type { Guide } from "@/components/guides/guides";
import { usdAmountFromLabel } from "@/lib/payments/try-display";
import { localeUrl, type IndexableRoute } from "@/lib/seo/alternates";
import { siteOrigin } from "@/lib/site-url";

/**
 * schema.org yapısal verisi — AEO'nun (Answer Engine Optimization) taşıyıcısı.
 *
 * NE İŞE YARIYOR: Google'ın AI Overview kutusu, sesli asistanlar ve üretken
 * arama motorları bir sayfayı "okuyup anlamak" yerine önce makine tarafından
 * okunabilir bir özet arıyor. `FAQPage` bu ürünün elindeki en hazır kaldıraç:
 * sorular ve cevaplar iki dilde zaten yazılmış durumda.
 *
 * ⚠️ İKİ KURAL:
 *
 * 1) BURADA YENİ METİN YAZILMAZ. Her alan mevcut mesaj dosyalarından okunur.
 *    Yapısal veri, ekranda görünmeyen bir şeyi iddia ederse hem Google'ın
 *    yapısal veri politikasını ihlal eder hem de design.md §1 / PRD FR-07'nin
 *    yasakladığı türden bir iddia üretme riski doğar.
 * 2) HUKUKİ GARANTİ İDDİASI YOK. `SoftwareApplication` ne yaptığını söyler;
 *    çıktının geçerliliği hakkında hiçbir şey söylemez.
 *
 * `@id` çapaları (`#organization`, `#website`) grafiği birbirine bağlar —
 * böylece `WebSite` ile `SoftwareApplication` aynı yayıncıyı iki kez tarif
 * etmek yerine tek bir düğüme işaret eder.
 */

const ORGANIZATION_ID = `${siteOrigin()}/#organization`;

/**
 * Kurum + site kimliği. Dizine giren HER sayfada basılır (landing ve `(site)`
 * grubu); oturum arkasındaki yüzeylerde basılmaz, çünkü orada okuyacak bir
 * tarayıcı yok.
 */
export async function SiteStructuredData({ locale }: { locale: string }) {
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tEntity = await getTranslations({ locale, namespace: "legal.entity" });
  const origin = siteOrigin();

  // `legal.entity.email` dolu, geri kalanı boş — tescilli şirket yok. Boş bir
  // alanı şemaya yazmak yerine HİÇ yazmamak doğru: `legalName: ""` bir bilgi
  // değil, yanlış bir iddiadır.
  const email = tEntity("email");

  return (
    <JsonLd
      data={[
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": ORGANIZATION_ID,
          name: tNav("brand"),
          url: origin,
          logo: `${origin}/brand/sozlesmeai-logo.png`,
          ...(email ? { email } : {}),
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "@id": `${origin}/#website`,
          name: tNav("brand"),
          url: localeUrl(locale, ""),
          inLanguage: locale,
          publisher: { "@id": ORGANIZATION_ID },
        },
      ]}
    />
  );
}

/** Landing: ürünün kendisi + SSS. */
export async function LandingStructuredData({ locale }: { locale: string }) {
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tMeta = await getTranslations({ locale, namespace: "meta" });
  const tPricing = await getTranslations({ locale, namespace: "pricing.tier" });
  const tFaq = await getTranslations({ locale, namespace: "faq" });

  // Fiyat ekrandaki dizeden okunur, koda yazılmaz (bkz. usdAmountFromLabel).
  // Ayrıştırılamazsa `offers` BLOĞU HİÇ BASILMAZ — eksik bir alan, ekranla
  // çelişen bir rakamdan iyidir.
  const price = usdAmountFromLabel(tPricing("price"));

  return (
    <JsonLd
      data={[
        {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "@id": `${siteOrigin()}/#software`,
          name: tNav("brand"),
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: localeUrl(locale, ""),
          description: tMeta("description"),
          inLanguage: locale,
          publisher: { "@id": ORGANIZATION_ID },
          ...(price
            ? {
                offers: {
                  "@type": "Offer",
                  name: tPricing("name"),
                  price,
                  priceCurrency: "USD",
                  category: "OneTimePayment",
                },
              }
            : {}),
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${localeUrl(locale, "")}#faq`,
          inLanguage: locale,
          // Liste `faq-section.tsx`ten geliyor: ekranda görünenle şemadaki
          // soru kümesi tanım gereği aynı.
          mainEntity: FAQ_ITEMS.map((key) => ({
            "@type": "Question",
            name: tFaq(`items.${key}.question`),
            acceptedAnswer: { "@type": "Answer", text: tFaq(`items.${key}.answer`) },
          })),
        },
      ]}
    />
  );
}

/**
 * Rehber detay sayfası: `Article` + o sayfaya özgü `FAQPage`.
 *
 * Landing'in `LandingStructuredData`sından farkı: burada `FAQPage` tek bir
 * sabit listeden değil, HER rehberin KENDİ `faq` dizisinden besleniyor —
 * ekranda `GuideView`in bastığı S/C bloğuyla birebir aynı kaynak (guides.ts),
 * ekranda olmayan bir soru şemaya asla sızmaz.
 *
 * `t` NAMESPACE'SİZ: `guide.*Key` alanları TAM yol tutuyor (bkz. guides.ts).
 */
export async function GuideStructuredData({
  locale,
  guide,
}: {
  locale: string;
  guide: Guide;
}) {
  const t = await getTranslations({ locale });
  const url = localeUrl(locale, `/guides/${guide.slug}`);

  return (
    <JsonLd
      data={[
        {
          "@context": "https://schema.org",
          "@type": "Article",
          "@id": `${url}#article`,
          headline: t(guide.titleKey),
          description: t(guide.metaDescriptionKey),
          inLanguage: locale,
          datePublished: guide.updatedAt,
          dateModified: guide.updatedAt,
          author: { "@id": ORGANIZATION_ID },
          publisher: { "@id": ORGANIZATION_ID },
          mainEntityOfPage: url,
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${url}#faq`,
          inLanguage: locale,
          mainEntity: guide.faq.map((item) => ({
            "@type": "Question",
            name: t(item.questionKey),
            acceptedAnswer: { "@type": "Answer", text: t(item.answerKey) },
          })),
        },
      ]}
    />
  );
}

/**
 * `/yapay-zeka-ile-sozlesme-hazirlama` — ticari niyet sayfasının kendi
 * `FAQPage`i. `GuideStructuredData`ten farkı: bu sayfa bir `Guide` değil (tek
 * sayfa, `GUIDES` dizisinde yok), bu yüzden `Article` basmıyor — yalnızca
 * `FAQPage`, ekrandaki `AiDraftingView`in bastığı S/C bloğuyla aynı kaynaktan
 * (`AI_DRAFTING_FAQ_ITEMS`).
 */
export async function AiDraftingStructuredData({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "aiDrafting.faq" });
  const url = localeUrl(locale, "/yapay-zeka-ile-sozlesme-hazirlama");

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: locale,
        mainEntity: AI_DRAFTING_FAQ_ITEMS.map((key) => ({
          "@type": "Question",
          name: t(`items.${key}.question`),
          acceptedAnswer: { "@type": "Answer", text: t(`items.${key}.answer`) },
        })),
      }}
    />
  );
}

/**
 * `(site)` sayfaları için kırıntı yolu — arama sonucunda URL yerine
 * "SözleşmeAI › Hakkımızda" görünmesini sağlar.
 */
export async function BreadcrumbStructuredData({
  locale,
  path,
  label,
}: {
  locale: string;
  path: Exclude<IndexableRoute, "">;
  label: string;
}) {
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: tNav("brand"), item: localeUrl(locale, "") },
          { "@type": "ListItem", position: 2, name: label, item: localeUrl(locale, path) },
        ],
      }}
    />
  );
}
