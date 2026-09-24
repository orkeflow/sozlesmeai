import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { DemoSection } from "@/components/landing/demo-section";
import { FaqSection } from "@/components/landing/faq-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { FinalCta } from "@/components/landing/final-cta";
import { FlowSection } from "@/components/landing/flow-section";
import { Hero } from "@/components/landing/hero";
import { ProblemSection } from "@/components/landing/problem-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { RoadmapSection } from "@/components/landing/roadmap-section";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { TemplatesSection } from "@/components/landing/templates-section";
import { TrustSection } from "@/components/landing/trust-section";
import { localeAlternates } from "@/lib/seo/alternates";
import {
  LandingStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

/**
 * Yalnızca `alternates` — başlık ve açıklama kök layout'tan (`meta.*`) gelir.
 * Buraya bir `title` yazmak `title.template`i tetikler ve markayı iki kez
 * basardı; landing `title.default`u olduğu gibi kullanmalı.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: localeAlternates(locale, "") };
}

/**
 * Landing page — design.md §6'daki bölüm sırası.
 * Navbar → Hero → Problem → Ürün akışı → Canlı demo → Hazır şablonlar
 * → Özellikler → Sırada ne var → Fiyat → Güven → SSS → Final CTA.
 */
export default async function LandingPage({
  params,
}: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <SiteStructuredData locale={locale} />
      <LandingStructuredData locale={locale} />
      <SiteHeader />
      <main id="main" className="grow">
        <Hero />
        <ProblemSection />
        <FlowSection />
        <DemoSection />
        <TemplatesSection />
        <FeaturesSection />
        <RoadmapSection />
        <PricingSection />
        <TrustSection />
        <FaqSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
