import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Container } from "@/components/landing/container";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { SiteStructuredData, WebPageStructuredData } from "@/components/seo/structured-data";
import { Link } from "@/i18n/navigation";
import { localeAlternates } from "@/lib/seo/alternates";
import { getActiveProductGuides } from "@/lib/seo/product-guides";

export async function generateMetadata({ params }: PageProps<"/[locale]/guides">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "productGuides" });
  return { title: t("index.metaTitle"), description: t("index.description"), alternates: localeAlternates(locale, "/guides") };
}

export default async function GuidesPage({ params }: PageProps<"/[locale]/guides">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "productGuides" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <WebPageStructuredData
        locale={locale}
        type="CollectionPage"
        path="/guides"
        name={t("index.title")}
        items={getActiveProductGuides().map((guide) => ({ name: t(`items.${guide.id}.title`), path: guide.path }))}
      />
      <Container className="py-14 sm:py-20">
        <Breadcrumbs locale={locale} path="/guides" label={t("index.title")} />
        <h1 className="mt-8 max-w-3xl font-heading text-4xl font-bold tracking-tight text-ink-950 sm:text-5xl">{t("index.title")}</h1>
        <p className="mt-6 max-w-2xl text-body leading-relaxed text-stone-600">{t("index.description")}</p>
        <ul className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {getActiveProductGuides().map((guide) => (
            <li key={guide.id} className="border-t border-stone-200 pt-6">
              <h2 className="text-card-title text-ink-950">
                <Link href={guide.path} className="underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600">{t(`items.${guide.id}.title`)}</Link>
              </h2>
              <p className="mt-3 max-w-xl text-body leading-relaxed text-stone-600">{t(`items.${guide.id}.summary`)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-12 max-w-2xl text-helper leading-relaxed text-stone-600">{t("disclaimer")}</p>
      </Container>
    </>
  );
}
