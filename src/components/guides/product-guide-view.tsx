import { getFormatter, getTranslations } from "next-intl/server";

import { Container } from "@/components/landing/container";
import { JsonLd } from "@/components/seo/json-ld";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getTemplate } from "@/lib/contracts/templates";
import { localeUrl } from "@/lib/seo/alternates";
import { getActiveProductGuides, GUIDE_MODIFIED_AT, GUIDE_PUBLISHED_AT, type ProductGuide } from "@/lib/seo/product-guides";
import { siteOrigin } from "@/lib/site-url";

const CHECKS = ["parties", "subject", "conditions", "review"] as const;
const FAQ_KEYS = ["prepare", "unknown", "adapt", "specific"] as const;
const EXAMPLES = ["scope", "conditions"] as const;
const STEPS = ["purpose", "parties", "conditions", "review"] as const;

export async function ProductGuideView({ locale, guide }: { locale: string; guide: ProductGuide }) {
  const [t, tTemplates, tNav, format] = await Promise.all([
    getTranslations({ locale, namespace: "productGuides" }),
    getTranslations({ locale, namespace: "dashboard.templates" }),
    getTranslations({ locale, namespace: "nav" }),
    getFormatter({ locale }),
  ]);
  // Ekrandaki tarih, `Article.datePublished`/`dateModified` ile aynı sabitten:
  // elle yazılmış bir tarih sabit değişince şemadan ayrılırdı. UTC, çünkü
  // "2026-10-09" UTC gece yarısı olarak ayrıştırılıyor.
  const formatDate = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "long", timeZone: "UTC" });
  const template = getTemplate(guide.templateId)!;
  const url = localeUrl(locale, guide.path);
  const title = t(`items.${guide.id}.title`);
  const summary = t(`items.${guide.id}.summary`);
  const faqs = FAQ_KEYS.map((key) => ({
    question: t(`items.${guide.id}.faq.${key}.question`),
    answer: t(`items.${guide.id}.faq.${key}.answer`),
  }));
  const fields = template.fields.map((field) => ({ label: tTemplates(field.labelKey), required: field.required }));
  // Only visible publisher information is asserted; no invented expert or reviewer.
  const articleBody = [summary, t(`items.${guide.id}.intro`), ...CHECKS.map((key) => t(`items.${guide.id}.checklist.${key}`)), ...fields.map((field) => field.label), ...faqs.flatMap((faq) => [faq.question, faq.answer])].join("\n\n");

  return (
    <>
      <SiteStructuredData locale={locale} />
      <JsonLd data={[
        {
          "@context": "https://schema.org", "@type": "Article", "@id": `${url}#article`,
          headline: title, description: summary, articleBody, url, inLanguage: locale,
          datePublished: GUIDE_PUBLISHED_AT, dateModified: GUIDE_MODIFIED_AT,
          author: { "@id": `${siteOrigin()}/#organization` },
          publisher: { "@id": `${siteOrigin()}/#organization` },
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          about: { "@id": `${siteOrigin()}/#software` },
          image: `${localeUrl(locale, "")}/opengraph-image`,
        },
        {
          "@context": "https://schema.org", "@type": "FAQPage", "@id": `${url}#questions`, inLanguage: locale,
          mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
        },
      ]} />
      <Container className="py-12 sm:py-20">
        <Breadcrumbs locale={locale} path={guide.path} label={title} parent={{ path: "/guides", label: t("index.title") }} />
        <article className="mt-8 max-w-3xl">
          <header>
            <h1 className="font-heading text-4xl font-bold leading-tight tracking-tight text-ink-950 sm:text-5xl">{title}</h1>
            <p className="mt-6 text-lg leading-relaxed text-stone-800">{summary}</p>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-helper text-stone-600">
              <span>{t("publisher", { name: tNav("brand") })}</span>
              <span>{t("published")} <time dateTime={GUIDE_PUBLISHED_AT}>{formatDate(GUIDE_PUBLISHED_AT)}</time></span>
              <span>{t("updated")} <time dateTime={GUIDE_MODIFIED_AT}>{formatDate(GUIDE_MODIFIED_AT)}</time></span>
            </p>
            <p className="mt-6 text-body leading-relaxed text-stone-600">{t(`items.${guide.id}.intro`)}</p>
          </header>
          <section className="mt-12" aria-labelledby="checklist">
            <h2 id="checklist" className="text-2xl font-semibold text-ink-950">{t("checklistTitle")}</h2>
            <ul className="mt-5 flex list-disc flex-col gap-3 pl-5 text-body leading-relaxed text-stone-800">
              {CHECKS.map((key) => <li key={key}>{t(`items.${guide.id}.checklist.${key}`)}</li>)}
            </ul>
          </section>
          <section className="mt-12" aria-labelledby="fields">
            <h2 id="fields" className="text-2xl font-semibold text-ink-950">{t("fieldsTitle")}</h2>
            <p className="mb-5 mt-3 text-body leading-relaxed text-stone-600">{t("fieldsNote")}</p>
            <Table>
              <TableHeader><TableRow><TableHead scope="col">{t("fieldLabel")}</TableHead><TableHead scope="col">{t("fieldStatus")}</TableHead></TableRow></TableHeader>
              <TableBody>{fields.map((field) => <TableRow key={field.label}><TableCell>{field.label}</TableCell><TableCell>{t(field.required ? "required" : "optional")}</TableCell></TableRow>)}</TableBody>
            </Table>
          </section>
          <section className="mt-12" aria-labelledby="examples">
            <h2 id="examples" className="text-2xl font-semibold text-ink-950">{t("examplesTitle")}</h2>
            <p className="mb-5 mt-3 text-body leading-relaxed text-stone-600">{t("examplesNote")}</p>
            <Table>
              <TableHeader><TableRow><TableHead scope="col">{t("exampleLabel")}</TableHead><TableHead scope="col">{t("explanationLabel")}</TableHead><TableHead scope="col">{t("adaptLabel")}</TableHead></TableRow></TableHeader>
              <TableBody>{EXAMPLES.map((key) => <TableRow key={key}><TableCell className="align-top">{t(`items.${guide.id}.examples.${key}.text`)}</TableCell><TableCell className="align-top">{t(`items.${guide.id}.examples.${key}.meaning`)}</TableCell><TableCell className="align-top">{t(`items.${guide.id}.examples.${key}.adapt`)}</TableCell></TableRow>)}</TableBody>
            </Table>
          </section>
          <section className="mt-12" aria-labelledby="workflow">
            <h2 id="workflow" className="text-2xl font-semibold text-ink-950">{t("workflowTitle")}</h2>
            <p className="mt-3 text-body leading-relaxed text-stone-600">{t("workflowNote")}</p>
            <ol className="mt-5 flex list-decimal flex-col gap-3 pl-5 text-body leading-relaxed text-stone-800">{STEPS.map((key) => <li key={key}>{t(`steps.${key}`)}</li>)}</ol>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <Button variant="secondary" asChild><Link href="/signup">{t("cta")}</Link></Button>
              {/* `#product` problem bölümüydü; örnekler `#demo`. `?demo=` vitrini bu
                  rehberin şablonuyla açar (demo-workbench.tsx). Canonical `/tr`. */}
              <Link href={{ pathname: "/", query: { demo: guide.templateId }, hash: "demo" }} className="text-body text-ink-900 underline underline-offset-4">{t("demoLink")}</Link>
            </div>
          </section>
          <section id="questions" className="mt-12" aria-labelledby="faq-title">
            <h2 id="faq-title" className="text-2xl font-semibold text-ink-950">{t("faqTitle")}</h2>
            {/* Soru `<h3>`: arama ve yanıt motorları cevabı başlığıyla birlikte alıyor. */}
            <div className="mt-5 flex flex-col gap-6">{faqs.map((faq) => <div key={faq.question}><h3 className="text-card-title text-ink-950">{faq.question}</h3><p className="mt-2 text-body leading-relaxed text-stone-600">{faq.answer}</p></div>)}</div>
          </section>
          <section className="mt-12 border-t border-stone-200 pt-6" aria-labelledby="method">
            <h2 id="method" className="text-card-title text-ink-950">{t("methodTitle")}</h2>
            <p className="mt-3 text-body leading-relaxed text-stone-600">{t("methodBody")}</p>
            <p className="mt-3 text-helper leading-relaxed text-stone-600">{t("disclaimer")}</p>
            <div className="mt-4 flex flex-wrap gap-5 text-helper text-ink-900">
              <Link href="/about" className="underline underline-offset-4">{t("aboutLink")}</Link>
              <Link href="/contact" className="underline underline-offset-4">{t("contactLink")}</Link>
              <Link href="/privacy" className="underline underline-offset-4">{t("privacyLink")}</Link>
            </div>
          </section>
          <aside className="mt-10" aria-labelledby="related">
            <h2 id="related" className="text-card-title text-ink-950">{t("relatedTitle")}</h2>
            <ul className="mt-4 flex flex-col gap-3 text-body text-ink-900">{getActiveProductGuides().filter((item) => item.id !== guide.id).map((item) => <li key={item.id}><Link href={item.path} className="underline underline-offset-4">{t(`items.${item.id}.title`)}</Link></li>)}</ul>
          </aside>
        </article>
      </Container>
    </>
  );
}
