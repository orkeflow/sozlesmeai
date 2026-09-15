"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export type Suggestion = {
  /** Listeden düşürmek için yerel kimlik — sunucuya gitmez. */
  id: string;
  kind: "add_clause" | "revise_clause";
  sectionKey: string;
  title: string;
  body: string;
  missing: string[];
  rationale: string;
};

/**
 * DraftPanel'e TEK prop olarak geçer. Dosya zaten 20 düz prop taşıyor;
 * öneri akışının yedi alanını tek tek eklemek imzayı okunmaz hale getirirdi.
 */
export type SuggestState = {
  items: Suggestion[];
  running: boolean;
  /**
   * `unavailable` (403 ai_not_available) tip düzeyinde taşınıyor ama bu panel
   * ŞABLON KATMANINDA HİÇ RENDER EDİLMİYOR (draft-panel.tsx, `aiEnabled`),
   * dolayısıyla pratikte buraya ulaşamaz. Birleşimi daraltmak, çağıranın
   * hatasını burada bir cast'e zorlardı — ucuz olan tipi geniş tutmak.
   */
  error: "limit" | "unavailable" | "generic" | null;
  applyError: boolean;
  /** O an taslağa yazılan önerinin id'si — yalnızca o kartın butonu kilitlenir. */
  applyingId: string | null;
  onRun: () => void;
  onApply: (suggestion: Suggestion) => void;
  onDismiss: (id: string) => void;
};

/**
 * AI madde önerileri — `contract-findings` bloğunun kardeşi, belgenin altında,
 * aynı tezgâhın içinde. Kart başına İKİ ikincil aksiyon var, hiçbiri
 * `primary` değil: n tane kırmızı buton design.md §1/§3'ün "%5 kırmızı, aynı
 * anda birden fazla kırmızı CTA gösterme" kuralını ihlal ederdi. Ekranın tek
 * birincil aksiyonu alt çubukta kalır.
 *
 * `contract-suggestions` sınıfı yazdırmada gizlenir (globals.css @media print)
 * — öneri kartları belgenin parçası değildir.
 */
function SuggestionPanel({ state }: { state: SuggestState }) {
  const t = useTranslations("dashboard.contractScreen.suggest");
  const tDraft = useTranslations("dashboard.contractScreen.draft");

  const { items, running, error, applyError, applyingId, onApply, onDismiss } = state;

  // Çalışırken bile önceki öneriler ekranda kalır; blok yalnızca hiç öneri
  // yokken ve hiç çalışmamışken tamamen gizlenir.
  if (items.length === 0 && !running && !error && !applyError) return null;

  return (
    <div className="contract-suggestions mx-auto mt-6 max-w-[794px] rounded-[var(--radius)] border border-stone-200 bg-paper-50 p-4">
      <h3 className="text-card-title font-heading text-ink-950">{t("title")}</h3>
      <p className="mt-1 text-helper text-stone-600">{t("disclaimer")}</p>

      {running && <p className="mt-3 text-body text-stone-600">{t("running")}</p>}
      {error && (
        <p className="mt-3 text-helper text-state-error">
          {t(error === "limit" ? "limitReached" : "error")}
        </p>
      )}
      {applyError && <p className="mt-3 text-helper text-state-error">{t("applyError")}</p>}

      {!running && items.length === 0 && !error && (
        <p className="mt-3 text-body text-stone-600">{t("empty")}</p>
      )}

      <ul className="mt-3 space-y-3">
        {items.map((suggestion) => (
          <li
            key={suggestion.id}
            className="rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-3"
          >
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-helper text-stone-600">{t(`kinds.${suggestion.kind}`)}</span>
              <h4 className="text-body font-medium text-ink-950">{suggestion.title}</h4>
            </div>

            <p className="mt-2 whitespace-pre-wrap font-[family-name:var(--font-contract)] text-contract text-stone-800">
              {suggestion.body}
            </p>

            {/* Belgedeki "eksik" kutusuyla AYNI dil (contract-document.tsx:262) —
                ikinci bir görsel dil icat edilmiyor. */}
            {suggestion.missing.length > 0 && (
              <p className="mt-2 rounded-[var(--radius)] border border-dashed border-stone-200 bg-paper-50 px-3 py-2 text-helper text-stone-600">
                {tDraft("missingLabel")}: {suggestion.missing.join(", ")}
              </p>
            )}

            {suggestion.rationale && (
              <p className="mt-2 text-helper text-stone-600">
                {t("rationaleLabel")}: {suggestion.rationale}
              </p>
            )}

            <div className="mt-3 flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onApply(suggestion)}
                disabled={applyingId !== null}
              >
                {applyingId === suggestion.id ? t("applying") : t("apply")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDismiss(suggestion.id)}
                disabled={applyingId !== null}
              >
                {t("dismiss")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { SuggestionPanel };
