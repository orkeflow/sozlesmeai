import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo/alternates";
import {
  AiDraftingStructuredData,
  BreadcrumbStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

import { AiDraftingView } from "@/components/commercial/ai-drafting-view";

/**
 * Ticari niyet sayfası — `yapay zeka ile sözleşme hazırlama` /
 * `online sözleşme hazırlama` (docs/seo/keywords.md C grubu). Kullanıcının
 * onayladığı TEK yeni rota türü (2026-09-28); `/about` ile birebir aynı
 * `generateMetadata`/render iskeleti — bu sayfa da `(site)` grubunun bir
 * üyesi, kendi navbar/footer'ı `SiteLayout`ten geliyor.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/yapay-zeka-ile-sozlesme-hazirlama">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "aiDrafting" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/yapay-zeka-ile-sozlesme-hazirlama"),
  };
}

export default async function AiDraftingPage({
  params,
}: PageProps<"/[locale]/yapay-zeka-ile-sozlesme-hazirlama">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "aiDrafting" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData
        locale={locale}
        path="/yapay-zeka-ile-sozlesme-hazirlama"
        label={t("title")}
      />
      <AiDraftingStructuredData locale={locale} />
      <AiDraftingView />
    </>
  );
}
