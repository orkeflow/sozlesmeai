import { useTranslations } from "next-intl";
import {
  Archive,
  CircleCheckBig,
  History,
  LayoutList,
  ScanSearch,
  ShieldCheck,
  SquarePen,
} from "lucide-react";

import { Container } from "@/components/landing/container";
import { SectionHeading } from "@/components/landing/section-heading";

const ITEMS = [
  { key: "sectioned", Icon: LayoutList },
  { key: "riskCheck", Icon: ScanSearch },
  { key: "versions", Icon: History },
  { key: "archive", Icon: Archive },
  { key: "control", Icon: ShieldCheck },
  { key: "approval", Icon: CircleCheckBig },
] as const;

/**
 * design.md §6.7 — özellikler ve güven mesajları tek bölümde. Eskiden ayrı bir
 * Güven bölümü (§6.9) vardı; sürüm geçmişi ve arşiv iki yerde anlatılıyordu.
 *
 * Kart ızgarası DEĞİL: solda ürünün ayırt edici işi (yazarak düzenleme) bir
 * önce/sonra örneğiyle, sağda çizgiyle ayrılmış düz satırlar. Kırmızı yok.
 * Hukuki garanti veya "tamamen hatasız sözleşme" iddiası YASAK.
 */
export function FeaturesSection() {
  const t = useTranslations("features");

  return (
    <section className="bg-paper-100 py-14 sm:py-28">
      <Container>
        <SectionHeading title={t("title")} description={t("description")} />

        <div className="mt-10 grid gap-8 sm:mt-14 lg:grid-cols-2 lg:gap-16">
          <div className="rounded-2xl bg-ink-950 p-6 sm:p-8 lg:self-start">
            <SquarePen className="size-6 text-paper-50" aria-hidden="true" />
            <h3 className="mt-4 text-card-title text-paper-50">
              {t("items.editing.title")}
            </h3>
            <p className="mt-2 text-body leading-relaxed text-stone-400">
              {t("items.editing.body")}
            </p>

            <dl className="mt-8 space-y-4">
              <div>
                <dt className="text-helper text-stone-400">
                  {t("items.editing.example.requestLabel")}
                </dt>
                <dd className="mt-1.5 rounded-[var(--radius)] border border-ink-800 bg-ink-900 px-4 py-3 text-body text-paper-50">
                  {t("items.editing.example.request")}
                </dd>
              </div>
              <div className="divide-y divide-stone-200 overflow-hidden rounded-[var(--radius)] bg-paper-50">
                <div className="px-4 py-3">
                  <dt className="text-helper text-stone-600">
                    {t("items.editing.example.beforeLabel")}
                  </dt>
                  <dd className="mt-1 font-contract text-body text-stone-600 line-through">
                    {t("items.editing.example.before")}
                  </dd>
                </div>
                <div className="bg-draft-ai-changed px-4 py-3">
                  <dt className="text-helper text-stone-600">
                    {t("items.editing.example.afterLabel")}
                  </dt>
                  <dd className="mt-1 font-contract text-body text-ink-950">
                    {t("items.editing.example.after")}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <ul className="divide-y divide-stone-200 border-y border-stone-200">
            {ITEMS.map(({ key, Icon }) => (
              <li key={key} className="flex gap-4 py-5">
                <Icon className="mt-0.5 size-5 shrink-0 text-ink-900" aria-hidden="true" />
                <div>
                  <h3 className="text-card-title text-ink-950">
                    {t(`items.${key}.title`)}
                  </h3>
                  <p className="mt-1 text-body leading-relaxed text-stone-600">
                    {t(`items.${key}.body`)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
