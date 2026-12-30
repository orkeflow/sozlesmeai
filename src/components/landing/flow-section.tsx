import { useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { SectionHeading } from "@/components/landing/section-heading";
import { cnType } from "@/lib/utils";

const STEPS = ["describe", "complete", "edit", "pdf", "share"] as const;

/**
 * design.md §6.4 — beş adımlı süreç.
 * Adım numarası ink-950, aktif adım brand-red-600, bağlantı çizgileri
 * stone-200. Landing'de "aktif" kavramı yok; ilk adım giriş noktası olduğu
 * için kırmızıyla işaretlenir, geri kalanı nötr kalır (kırmızı enflasyonu
 * olmaması için — design.md §3).
 */
export function FlowSection() {
  const t = useTranslations("flow");

  return (
    <section id="how-it-works" className="bg-paper-50 pb-14 sm:pb-28">
      <Container>
        <SectionHeading title={t("title")} description={t("description")} />

        <ol className="mt-10 grid gap-x-8 sm:mt-14 sm:gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, index) => {
            const isFirst = index === 0;
            return (
              <li key={step} className="relative flex gap-4 pb-8 last:pb-0 sm:block sm:pb-0">
                {/* Bağlantı çizgisi: telefonda dikey, masaüstünde yatay; son adımda yok. */}
                {index < STEPS.length - 1 ? (
                  <div
                    className="absolute bottom-0 left-4 top-8 w-px bg-stone-200 sm:hidden lg:bottom-auto lg:left-9 lg:right-0 lg:top-4 lg:block lg:h-px lg:w-auto"
                    aria-hidden="true"
                  />
                ) : null}

                <div className="relative flex shrink-0 items-start">
                  <span
                    className={cnType(
                      "text-helper",
                      "inline-flex size-8 items-center justify-center rounded-full font-semibold",
                      isFirst
                        ? "bg-brand-red-600 text-paper-50"
                        : "bg-paper-100 text-ink-950",
                    )}
                    data-numeric
                  >
                    {index + 1}
                  </span>
                </div>

                {/*
                  "Adım {n}" etiketi kaldırıldı: yukarıdaki rozet zaten
                  numarayı taşıyor, iki numaralandırma aynı bilgiyi iki kez
                  söylüyordu. Adımın kendi adı etiketin işini görür.
                */}
                <div>
                  <h3 className="mt-1 text-card-title text-ink-950 sm:mt-5">
                    {t(`steps.${step}.title`)}
                  </h3>
                  <p className="mt-2 text-body leading-relaxed text-stone-600">
                    {t(`steps.${step}.body`)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
