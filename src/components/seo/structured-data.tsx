import { getTranslations } from "next-intl/server";

import { JsonLd } from "@/components/seo/json-ld";
import { FAQ_ITEMS } from "@/components/landing/faq-section";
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
