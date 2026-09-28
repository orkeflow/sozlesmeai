import { useTranslations } from "next-intl";
import {
  CircleSlash,
  Eye,
  MessagesSquare,
  PlayCircle,
  Repeat2,
  TriangleAlert,
} from "lucide-react";

import { Container } from "@/components/landing/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { CATEGORY_ICONS } from "@/components/templates/template-icons";
import { getActiveTemplates } from "@/lib/contracts/templates";
import { getGuideBySlug, type GuideSlug } from "@/components/guides/guides";
import { AI_DRAFTING_FAQ_ITEMS } from "@/components/commercial/ai-drafting-faq";

const HOW_ITEMS = [
  { key: "ask", Icon: MessagesSquare },
  { key: "neverInvent", Icon: CircleSlash },
  { key: "neverAskTwice", Icon: Repeat2 },
  { key: "sameDocument", Icon: Eye },
  { key: "formWarning", Icon: TriangleAlert },
  { key: "demo", Icon: PlayCircle },
] as const;

/**
 * İlgili rehberler — plan B/C'nin "rehber dizininden ticari sayfaya ve
 * ticari sayfadan rehberlere bağlantı" maddesinin ikinci yönü. Dört rehber:
 * hazır şablonu olan dört tür (kira, iş, gizlilik, hizmet), yani bu sayfanın
 * "Hazır şablonlarla başla" bölümüyle birebir örtüşüyor.
 */
const RELATED_GUIDES: readonly GuideSlug[] = [
  "kira-sozlesmesinde-neler-olmali",
  "belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali",
  "gizlilik-sozlesmesi-nda-nedir",
  "serbest-calisan-hizmet-sozlesmesi-nasil-yapilir",
];

/**
 * `/yapay-zeka-ile-sozlesme-hazirlama` — ticari niyet sayfasının gövdesi.
 *
 * `guide-view.tsx`/`about-view.tsx` ile aynı kabuk (720 px okuma sütunu),
 * ama şablon listesi için genişliği aşan bir bölüm var (`templates-section.tsx`
 * deseni). KIRMIZI YOK: navbar zaten kendi kırmızı `/signup` düğmesini taşıyor
 * (design.md §3 — ekran başına tek birincil eylem); bu sayfanın kapanış
 * düğmesi `secondary`.
 *
 * ŞABLON LİSTESİ `getActiveTemplates()`TEN — CLAUDE.md "Ready templates":
 * "Never hand-write that list." Bir şablon draft/deprecated olursa burada da
 * kendiliğinden kaybolur; ürünün gerçekte yaptığı ile bu sayfanın iddiası
 * asla ayrışmaz.
 *
 * RESMÎ ŞEKLE TABİ TÜRLER İÇİN DİL BİLİNÇLİ SEÇİLDİ: "ürün bu türleri
 * üretmez" DEĞİL, "hazır şablonu yok, ekranda uyarır" (`templates.formNote`,
 * `faq.items.formBound`) — kod bunu (ör. `/draft`te bir form-bound reddi)
 * bugün garanti etmiyor (bkz. docs/legal/state.json açık madde), o yüzden
 * daha güçlü bir iddia yazılmadı.
 */
export function AiDraftingView() {
  const t = useTranslations();
  // `templates-section.tsx` ile aynı desen: `nameKey`/`descriptionKey`
  // "dashboard.templates" namespace'ine GÖRELİ (bkz. templates/types.ts
  // `MessageKey` yorumu), bu yüzden kök `t` değil namespace'e daraltılmış
  // ayrı bir çevirmen kullanılıyor.
  const tTemplates = useTranslations("dashboard.templates");
  const templates = getActiveTemplates();

  return (
    <Container className="max-w-[720px] py-16 sm:py-20">
      <header>
        <h1 className="font-heading text-page-title text-ink-950">
          {t("aiDrafting.title")}
        </h1>
        <p className="mt-6 rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-5 text-body font-medium leading-relaxed text-ink-950">
          {t("aiDrafting.lead")}
        </p>
      </header>

      <section className="mt-12">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("aiDrafting.how.title")}
        </h2>
        <ul className="mt-6 grid gap-6">
          {HOW_ITEMS.map(({ key, Icon }) => (
            <li key={key} className="flex gap-4">
              <Icon
                className="mt-0.5 size-5 shrink-0 text-ink-900"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-card-title text-ink-950">
                  {t(`aiDrafting.how.items.${key}.title`)}
                </h3>
                <p className="mt-2 text-helper leading-relaxed text-stone-600">
                  {t(`aiDrafting.how.items.${key}.body`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Şablon listesi hiç yoksa (tüm şablonlar draft) bölüm hiç çizilmez —
          templates-section.tsx'teki aynı kural. */}
      {templates.length > 0 && (
        <section className="mt-14">
          <h2 className="font-heading text-subsection text-ink-950">
            {t("aiDrafting.templates.title")}
          </h2>
          <p className="mt-3 max-w-[68ch] text-body leading-relaxed text-stone-600">
            {t("aiDrafting.templates.description")}
          </p>

          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {templates.map((template) => {
              const Icon = CATEGORY_ICONS[template.category];
              return (
                <li
                  key={template.id}
                  className="rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Icon className="size-5 text-ink-900" aria-hidden="true" />
                    <span className="rounded-full bg-paper-50 px-2.5 py-1 text-helper text-stone-600">
                      {tTemplates(`categories.${template.category}`)}
                    </span>
                  </div>
                  <h3 className="mt-3 text-card-title text-ink-950">
                    {tTemplates(template.nameKey)}
                  </h3>
                  <p className="mt-2 text-helper leading-relaxed text-stone-600">
                    {tTemplates(template.descriptionKey)}
                  </p>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 max-w-[68ch] text-helper leading-relaxed text-stone-600">
            {t("aiDrafting.templates.formNote")}
          </p>
        </section>
      )}

      <p className="mt-8 max-w-[68ch] text-helper leading-relaxed text-stone-600">
        {t("aiDrafting.pricing.note")}{" "}
        <Link
          href="/#pricing"
          className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
        >
          {t("aiDrafting.pricing.link")}
        </Link>
      </p>

      <section aria-labelledby="ai-drafting-faq-heading" className="mt-14 border-t border-stone-200 pt-10">
        <h2 id="ai-drafting-faq-heading" className="font-heading text-subsection text-ink-950">
          {t("aiDrafting.faq.title")}
        </h2>
        <dl className="mt-6 space-y-6">
          {AI_DRAFTING_FAQ_ITEMS.map((key) => (
            <div key={key}>
              <dt className="text-card-title text-ink-950">
                {t(`aiDrafting.faq.items.${key}.question`)}
              </dt>
              <dd className="mt-2 max-w-[68ch] text-body leading-relaxed text-stone-600">
                {t(`aiDrafting.faq.items.${key}.answer`)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-14 border-t border-stone-200 pt-10">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("aiDrafting.relatedGuides.title")}
        </h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {RELATED_GUIDES.map((slug) => {
            const guide = getGuideBySlug(slug);
            if (!guide) return null;
            return (
              <li key={slug}>
                <Link
                  href={`/guides/${slug}`}
                  className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
                >
                  {t(guide.titleKey)}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-helper">
          <Link
            href="/guides"
            className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
          >
            {t("aiDrafting.guidesLink")}
          </Link>
        </p>
      </section>

      <section className="mt-14 border-t border-stone-200 pt-10">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("aiDrafting.cta.title")}
        </h2>
        <p className="mt-3 max-w-lg text-body leading-relaxed text-stone-600">
          {t("aiDrafting.cta.body")}
        </p>
        <Button variant="secondary" size="lg" asChild className="mt-6">
          <Link href="/signup">{t("aiDrafting.cta.action")}</Link>
        </Button>
      </section>
    </Container>
  );
}
