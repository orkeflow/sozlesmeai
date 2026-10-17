import { getTranslations } from "next-intl/server";

import { JsonLd } from "@/components/seo/json-ld";
import { FAQ_ITEMS, faqAnswerKey } from "@/components/landing/faq-section";
import { PRICE_PDF_TRY, PRICE_SUBSCRIPTION_MONTHLY_TRY, subscriptionPriced } from "@/lib/billing/price";
import { localeUrl, type IndexableRoute } from "@/lib/seo/alternates";
import { siteOrigin } from "@/lib/site-url";
import { SOCIAL_PROFILES } from "@/lib/social";

/**
 * Structured data describes visible content and entity relationships.
 * It is neither required for AI search nor a guarantee of citations or rich results.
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
          // `public/brand/sozlesmeai-logo.png` DEĞİL: o şeffaf zeminde BEYAZ
          // wordmark, Google logoyu beyaz zeminde gösterir ve geriye yalnızca
          // kırmızı "AI" kalırdı. Apple ikonu koyu kare zeminde amblem
          // (180 × 180, Google'ın 112 px alt sınırının üstünde).
          logo: `${origin}/apple-icon.png`,
          ...(email
            ? {
                email,
                // Adres `/contact`ta destek kanalı olarak görünüyor.
                contactPoint: {
                  "@type": "ContactPoint",
                  contactType: "customer support",
                  email,
                  url: localeUrl(locale, "/contact"),
                },
              }
            : {}),
          // Footer'daki ikonlarla aynı liste — ekranda olmayan hesap iddia edilmez.
          sameAs: SOCIAL_PROFILES.map((profile) => profile.href),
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
  const tHero = await getTranslations({ locale, namespace: "hero" });
  const tPricing = await getTranslations({ locale, namespace: "pricing" });
  const tFaq = await getTranslations({ locale, namespace: "faq" });
  const monthly = subscriptionPriced() ? PRICE_SUBSCRIPTION_MONTHLY_TRY : null;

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
          description: tHero("description"),
          inLanguage: locale,
          publisher: { "@id": ORGANIZATION_ID },
          // Kartlarla aynı kaynak: price.ts (TRY, KDV dahil). Hak kartı bir
          // Offer (birim fiyat); Aylık Sınırsız yalnızca fiyatı belirlendiyse,
          // aylık yinelenen bir UnitPriceSpecification ile. Adlar/açıklamalar
          // kartların kendi metinleri.
          offers: [
            {
              "@type": "Offer",
              name: tPricing("rights.name"),
              description: tPricing("rights.tagline"),
              url: `${localeUrl(locale, "")}#pricing`,
              price: PRICE_PDF_TRY.toFixed(2),
              priceCurrency: "TRY",
              category: "OneTimePayment",
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: PRICE_PDF_TRY.toFixed(2),
                priceCurrency: "TRY",
                valueAddedTaxIncluded: true,
              },
            },
            ...(monthly === null
              ? []
              : [
                  {
                    "@type": "Offer",
                    name: tPricing("subscription.name"),
                    description: tPricing("subscription.tagline"),
                    url: `${localeUrl(locale, "")}#pricing`,
                    price: monthly.toFixed(2),
                    priceCurrency: "TRY",
                    category: "Subscription",
                    priceSpecification: {
                      "@type": "UnitPriceSpecification",
                      price: monthly.toFixed(2),
                      priceCurrency: "TRY",
                      valueAddedTaxIncluded: true,
                      billingDuration: "P1M",
                      unitCode: "MON",
                    },
                  },
                ]),
          ],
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
            // `t.markup` + etiketi içeriğine indirgemek: ekrandaki `<link>`
            // şemada düz metin olur, cümle aynı kalır.
            acceptedAnswer: {
              "@type": "Answer",
              text: tFaq.markup(faqAnswerKey(key), { link: (chunks) => chunks }),
            },
          })),
        },
      ]}
    />
  );
}

/**
 * Sayfanın türü (Hakkımızda / İletişim / rehber dizini). `name` sayfanın
 * görünür `<h1>`i; `items` verilirse ekrandaki liste `ItemList` olarak basılır
 * — sıra ve başlıklar ekrandakiyle aynı kaynaktan gelmeli.
 */
export function WebPageStructuredData({
  locale,
  type,
  path,
  name,
  items,
}: {
  locale: string;
  type: "AboutPage" | "ContactPage" | "CollectionPage";
  path: Exclude<IndexableRoute, "">;
  name: string;
  items?: { name: string; path: Exclude<IndexableRoute, ""> }[];
}) {
  const url = localeUrl(locale, path);

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": type,
        "@id": `${url}#webpage`,
        url,
        name,
        inLanguage: locale,
        isPartOf: { "@id": `${siteOrigin()}/#website` },
        about: { "@id": ORGANIZATION_ID },
        ...(items
          ? {
              mainEntity: {
                "@type": "ItemList",
                itemListElement: items.map((item, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: item.name,
                  url: localeUrl(locale, item.path),
                })),
              },
            }
          : {}),
      }}
    />
  );
}

/**
 * `(site)` sayfaları için kırıntı yolu — arama sonucunda URL yerine
 * "SözleşmeAI › Hakkımızda" görünmesini sağlar. `parent` verilirse üç
 * basamak olur.
 */
export async function BreadcrumbStructuredData({
  locale,
  path,
  label,
  parent,
}: {
  locale: string;
  path: Exclude<IndexableRoute, "">;
  label: string;
  parent?: { path: Exclude<IndexableRoute, "">; label: string };
}) {
  const tNav = await getTranslations({ locale, namespace: "nav" });

  const trail = [
    { name: tNav("brand"), item: localeUrl(locale, "") },
    ...(parent ? [{ name: parent.label, item: localeUrl(locale, parent.path) }] : []),
    { name: label, item: localeUrl(locale, path) },
  ];

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((entry, index) => ({
          "@type": "ListItem",
          position: index + 1,
          ...entry,
        })),
      }}
    />
  );
}
