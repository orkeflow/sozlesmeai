import { useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { SectionHeading } from "@/components/landing/section-heading";
import { CATEGORY_ICONS } from "@/components/templates/template-icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getActiveTemplates } from "@/lib/contracts/templates";
import { getActiveProductGuides } from "@/lib/seo/product-guides";

/**
 * design.md §6.6 — paper-50 zemin, paper-100 kartlar, stone-200 kenarlık,
 * ink-900 çizgisel ikon. Kartlarda kırmızı YOK.
 *
 * Liste şablon REGISTRY'sinden geliyor (`getActiveTemplates`), elle yazılmış
 * bir kopyadan değil: ürüne eklenen bir şablon burada kendiliğinden görünür,
 * "draft"/"deprecated" olan hiç çıkmaz. Landing'in ürünle ayrışması, bu
 * bölümün var oluş sebebiydi — ikinci bir liste aynı ayrışmayı geri getirirdi.
 *
 * Adlar `dashboard.templates` altından okunuyor: pazarlama sayfasının
 * dashboard metnine uzanması bilinçli bedel, şablon adının tek kaynağı kalsın
 * diye. Bölümün kendi metni (`readyTemplates`) ayrı durur.
 *
 * The template form requires a session. The preparation-guide links below
 * are public and explain what to prepare before opening the application.
 */
export function TemplatesSection() {
  const t = useTranslations("readyTemplates");
  const tTemplates = useTranslations("dashboard.templates");
  const templates = getActiveTemplates();
  const guides = getActiveProductGuides();

  // Her şablon yayından kaldırılmışsa bölüm hiç çizilmez: başlığın altında boş
  // bir ızgara, olmayan bir özelliği vadeden bir bölümden daha kötüdür.
  if (templates.length === 0) return null;

  return (
    <section id="templates" className="bg-paper-50 py-14 sm:py-28">
      <Container>
        <SectionHeading title={t("title")} description={t("description")} />

        {/*
          Sütun sayısı registry'deki şablon sayısına bağlı: 4 şablon
          `lg:grid-cols-3`'te ikinci satırda 1/3 genişlikte öksüz bir kart
          bırakıyordu. Şablon eklenir/çıkarılırsa bu sınıf gözden geçirilmeli
          (CLAUDE.md zaten şablon değişikliğinin bir metin düzenlemesi de
          olduğunu söylüyor).
        */}
        <ul className="mt-10 grid gap-4 sm:mt-14 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map((template) => {
            const Icon = CATEGORY_ICONS[template.category];
            const guide = guides.find((item) => item.templateId === template.id);
            return (
              <li
                key={template.id}
                className="rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-5 sm:p-6"
              >
                {/* Kategori etiketi yok: kartın adını tekrar ediyordu. */}
                <div className="flex items-center gap-3 sm:block">
                  <Icon className="size-6 shrink-0 text-ink-900" aria-hidden="true" />
                  <h3 className="text-card-title text-ink-950 sm:mt-4">
                    {tTemplates(template.nameKey)}
                  </h3>
                </div>
                <p className="mt-2 text-body leading-relaxed text-stone-600">
                  {tTemplates(template.descriptionKey)}
                </p>
                {guide ? (
                  <Link href={guide.path} className="mt-4 inline-block text-helper text-ink-900 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600">
                    {t("guideLink", { name: tTemplates(template.nameKey) })}
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Button variant="secondary" size="lg" asChild>
            <Link href="/signup">{t("cta")}</Link>
          </Button>
          <p className="max-w-md text-helper leading-relaxed text-stone-600">
            {t("note")}
          </p>
          <Link href="/guides" className="text-helper text-ink-900 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600">
            {t("allGuides")}
          </Link>
        </div>
      </Container>
    </section>
  );
}
