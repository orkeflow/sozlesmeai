"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Minus, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { Link } from "@/i18n/navigation";
import { RightsQuantityPicker } from "@/components/billing/rights-quantity-picker";
import { ContractDocument } from "@/components/contracts/contract-document";
import { SuggestionPanel, type SuggestState } from "@/components/contracts/suggestion-panel";
import { A4 } from "@/lib/contracts/document-model";
import { requiresExternalForm, type FormRequirement } from "@/lib/contracts/form-requirement";
import { subscriptionPriced } from "@/lib/billing/price";
import type { ContractSection } from "@/lib/contracts/schema";

/** PDF üretiminin ayrı başarısızlık sebepleri — bkz. aşağıdaki render.
 *  `paymentUnavailable` = ödeme sayfası açılamadı (Lemon Squeezy
 *  yapılandırılmamış ya da API'si cevap vermedi); tekrar denemek çoğu zaman
 *  işe yaramaz. `paymentPending` = ödeme sayfasından dönüldü ama webhook
 *  henüz gelmedi; PDF birazdan hazır olur. */
export type PdfErrorKind = "paymentUnavailable" | "paymentPending" | "busy" | "generic" | null;

export type VersionEntry = {
  id: string;
  versionNo: number;
  source: "ai_draft" | "ai_edit" | "manual";
  sections: ContractSection[];
};

export type Finding = {
  id: number;
  code: string;
  severity: "info" | "warning" | "error";
  sectionKey: string | null;
  detail: string;
};

/**
 * Bulgu başına "AI ile onar" — `SuggestState` gibi TEK prop. Üretilen
 * düzeltme öneri panelinde normal bir kart olarak görünür.
 */
export type FixState = {
  /** O an düzeltmesi istenen bulgu — yalnızca onun düğmesi "hazırlanıyor" der. */
  fixingId: number | null;
  /** `stale` = 409 stale_findings (taslak kontrolden sonra değişti). */
  error: "limit" | "stale" | "empty" | "generic" | null;
  /** Düzeltmesi taslağa yazılmış bulgular. */
  fixedIds: number[];
  /** Öneri akışı çalışırken/yazarken onar düğmeleri kilitli. */
  locked: boolean;
  onFix: (findingId: number) => void;
};

/**
 * `empty_critical_field` onarılmaz: o boşluğu yalnızca kullanıcının vereceği
 * bilgi doldurur, AI ancak yer tutucu yazabilir (FR-04).
 */
function isFixable(f: Finding) {
  return f.sectionKey !== null && f.code !== "empty_critical_field";
}

const FINDING_CODES = [
  "party_name_mismatch",
  "date_inconsistency",
  "payment_mismatch",
  "undefined_term",
  "empty_critical_field",
  "conflicting_clause",
  "other",
] as const;

/** design.md §13 sınırları: %75 – %125. Zoom yalnızca ekranı etkiler. */
const ZOOM_STEPS = [75, 90, 100, 110, 125] as const;
const DEFAULT_ZOOM_INDEX = 2;

/**
 * design.md §8 sağ panel — paper-100 çalışma tezgâhı, üzerinde paper-50 A4
 * belge. Okuma modunda taslak <ContractDocument> ile gerçek bir sözleşme
 * belgesi olarak render edilir; ELLE DÜZENLEME modunda bölüm kartı editörü
 * (aşağıda) korunur — belge görünümü bir metin editörü değildir.
 */
function DraftPanel({
  status,
  contractTitle,
  versionNo,
  previousSections,
  sections,
  versions,
  viewingVersionId,
  onSelectVersion,
  canEdit,
  onSaveSections,
  saving,
  findings,
  onRunReview,
  reviewing,
  reviewError,
  fix,
  suggest,
  onApprove,
  approving,
  shareSlot,
  onDownloadPdf,
  downloadingPdf,
  pdfError,
  pdfFree,
  paymentConsentOpen,
  rightsBalance,
  subscriptionAvailable,
  onSpendRight,
  onProceedToPayment,
  verifyingPayment,
  formRequirement,
}: {
  status: "draft" | "review" | "ready" | "shared" | "error";
  contractTitle: string;
  versionNo: number;
  previousSections?: ContractSection[];
  sections: ContractSection[];
  versions: VersionEntry[];
  viewingVersionId: string | null;
  onSelectVersion: (id: string | null) => void;
  canEdit: boolean;
  onSaveSections: (sections: ContractSection[]) => Promise<boolean>;
  saving: boolean;
  findings: Finding[];
  onRunReview: () => void;
  reviewing: boolean;
  reviewError: "limit" | "generic" | null;
  fix: FixState;
  /**
   * Öneri akışının yedi alanı TEK prop olarak geliyor. Bu imza zaten 20 düz
   * prop taşıyor; yedi tane daha eklemek okunmaz hale getirirdi (bkz.
   * suggestion-panel.tsx → SuggestState).
   */
  suggest: SuggestState;
  onApprove: () => void;
  approving: boolean;
  shareSlot?: React.ReactNode;
  onDownloadPdf: () => void;
  downloadingPdf: boolean;
  pdfError: PdfErrorKind;
  /** Bu sözleşmenin PDF'i ücretsiz mi; değilse onay diyaloğu ücret cümlesini ekler. */
  pdfFree: boolean;
  /** PDF bir hak gerektirdi (402): onay adımı açık. */
  paymentConsentOpen: boolean;
  /** 402'deki kalan sözleşme hakkı. > 0 ise adım satın alma yerine "1 hak kullan" olur. */
  rightsBalance: number;
  /** Aylık Sınırsız satılabilir mi — adımda /billing bağlantısı. */
  subscriptionAvailable: boolean;
  /** Yalnızca onay kutusu işaretliyken çağrılır; havuzdan bir hak harcar. */
  onSpendRight: () => void;
  /** Yalnızca onay kutuları işaretliyken çağrılır; `quantity` adet hak satın alır. */
  onProceedToPayment: (quantity: number) => void;
  /** Ödeme sayfasından dönüldü, webhook/PDF yoklanıyor — düğme metni "Hazırlanıyor"dan ayrışır. */
  verifyingPayment: boolean;
  /** `contract_types.form_requirement` — null: tür yok ya da sözlükte değil. */
  formRequirement: FormRequirement | null;
}) {
  const t = useTranslations("dashboard.contractScreen");
  const tStatus = useTranslations("dashboard.status");
  const tVersions = useTranslations("dashboard.contractScreen.versions.sourceLabels");
  const tFindings = useTranslations("dashboard.contractScreen.review.findings");

  const pdfButtonLabel = downloadingPdf
    ? verifyingPayment
      ? t("pdf.verifyingPayment")
      : t("pdf.preparing")
    : t("pdf.download");

  const [editMode, setEditMode] = React.useState(false);
  const [draft, setDraft] = React.useState<ContractSection[]>(sections);
  const isViewingHistory = viewingVersionId !== null;

  const [zoomIndex, setZoomIndex] = React.useState<number>(DEFAULT_ZOOM_INDEX);
  const zoom = ZOOM_STEPS[zoomIndex];

  /**
   * Dar ekranda A4 taşmasın (design.md §12 "mobilde kullanılabilir mi"):
   * tezgâh genişliği ölçülür, belge gerektiği kadar küçültülür. Kullanıcının
   * zoom'u bunun ÜSTÜNE çarpan olarak biner.
   */
  const deskRef = React.useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = React.useState(1);

  React.useEffect(() => {
    const node = deskRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width - 32;
      setFitScale(Math.min(1, available / A4.widthPx));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const documentScale = fitScale * (zoom / 100);

  // `draft` yalnızca editMode true iken okunur (bkz. `displayed` altta) —
  // startEdit() zaten güncel `sections`'ı kopyalayarak başlatır, bu yüzden
  // `!editMode` durumunda ayrıca senkronize eden bir efekte gerek yok.

  // Kaydedilmemiş değişiklik varken sekmeyi kapatma uyarısı (FR-06).
  React.useEffect(() => {
    if (!editMode) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [editMode]);

  const startEdit = () => {
    setDraft(sections);
    setEditMode(true);
  };

  const cancelEdit = () => {
    setDraft(sections);
    setEditMode(false);
  };

  const save = async () => {
    const ok = await onSaveSections(draft);
    if (ok) setEditMode(false);
  };

  const updateSection = (index: number, patch: Partial<ContractSection>) => {
    setDraft((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeSection = (index: number) => {
    setDraft((prev) => prev.filter((_, i) => i !== index));
  };

  const addSection = () => {
    setDraft((prev) => [
      ...prev,
      { key: `section_${prev.length + 1}`, title: "", body: "", status: "draft", missing: [], lastEditedBy: "user" },
    ]);
  };

  const displayed = editMode ? draft : sections;
  // "draft"ta risk kontrolü tek birincil aksiyondur; "review"da onay öne
  // geçer; "ready"de ikisi de ikincildir (onay zaten verildi, design.md §5:
  // ekran başına tek birincil aksiyon — burada hiç kalmaması da geçerlidir).
  const reviewIsPrimary = status === "draft";

  /**
   * Onay `draft`ta da görünür ve bu KOŞULSUZ, 2026-09-20: `draft → review`
   * geçişini yapan TEK kod /review rotası (`update contracts set
   * status='review'`), yani onay yalnızca `review`da görünseydi risk kontrolü
   * PDF'in zorunlu ön adımı olurdu — her PDF'e bir opus çağrısı eklerdi ve
   * şablonunu doldurup indirmek isteyen kullanıcıya saf sürtünme olurdu.
   * Risk kontrolü İSTEĞE BAĞLI kalıyor.
   *
   * Tek birincil aksiyon kuralı `reviewIsPrimary` ile korunuyor: `draft`ta
   * kırmızı olan risk kontrolü, onay ikincil; `review`da tersi.
   *
   * `approveContractAction` sunucuda zaten `.in("status", ["draft","review"])`
   * kabul ediyor, yani bu yalnızca bir görünürlük koşulu; sunucu tarafında
   * gevşetilen bir şey yok.
   */
  const canApprove = status === "draft" || status === "review";

  return (
    // `w-full min-w-0`: tezgâh genişliği ResizeObserver ile ölçülüp belgenin
    // ölçeğini belirliyor. Panel içeriğine göre daralabilseydi belge genişliği
    // → panel genişliği → ölçek → belge genişliği diye geri besleme kurulurdu.
    <div className="flex h-full w-full min-w-0 flex-col bg-paper-100">
      <div className="contract-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-paper-100 p-4">
        <div className="flex items-center gap-3">
          <h2 className="text-card-title font-heading text-ink-950">{t("draft.title")}</h2>
          <StatusBadge status={status}>{tStatus(status)}</StatusBadge>
        </div>
        <div className="flex items-center gap-2">
          {!editMode && (
            <>
              <span className="rounded-[var(--radius-sm)] border border-stone-200 px-1.5 py-0.5 text-helper text-stone-600">
                {t("preview.a4")}
              </span>
              <div className="flex items-center gap-0.5 rounded-[var(--radius-sm)] border border-stone-200">
                <button
                  type="button"
                  onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
                  disabled={zoomIndex === 0}
                  aria-label={t("preview.zoomOut")}
                  className="flex size-7 items-center justify-center rounded-[var(--radius-sm)] text-stone-600 hover:bg-paper-50 disabled:opacity-30"
                >
                  <Minus className="size-3.5" aria-hidden="true" />
                </button>
                <span
                  className="min-w-[3rem] text-center text-helper text-stone-600"
                  aria-label={t("preview.zoomLevel", { zoom })}
                  data-numeric
                >
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
                  disabled={zoomIndex === ZOOM_STEPS.length - 1}
                  aria-label={t("preview.zoomIn")}
                  className="flex size-7 items-center justify-center rounded-[var(--radius-sm)] text-stone-600 hover:bg-paper-50 disabled:opacity-30"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
          {versions.length > 0 && (
            <Select
              className="h-9 w-auto min-w-[10rem]"
              value={viewingVersionId ?? "latest"}
              onChange={(e) => onSelectVersion(e.target.value === "latest" ? null : e.target.value)}
              aria-label={t("versions.title")}
            >
              <option value="latest">{t("versions.current")}</option>
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNo} — {tVersions(v.source)}
                </option>
              ))}
            </Select>
          )}
        </div>
      </div>

      <div
        ref={deskRef}
        className="contract-desk flex-1 overflow-auto bg-paper-100 p-4 shadow-[inset_0_2px_4px_rgba(13,13,15,0.05)]"
      >
        {/* Şekil şartı uyarısı. `simple_written` türlerde HİÇ çıkmaz: ekranı
            her sözleşmede bir uyarıyla açmak, uyarıyı görünmez yapardı.
            `.contract-form-notice` baskıda gizlenir (globals.css) — not
            belgenin kendi disclaimer satırında zaten basılıyor, bu kutu
            ekran kroması. */}
        {formRequirement && formRequirement !== "simple_written" && !isViewingHistory && (
          <Alert variant="warning" className="contract-form-notice mb-4">
            <p className="font-medium">{t("formRequirement.title")}</p>
            <AlertDescription className="mt-1">
              {t(`formRequirement.kinds.${formRequirement}`)}
            </AlertDescription>
          </Alert>
        )}

        {isViewingHistory && (
          <Alert variant="neutral" className="mb-4 flex items-center justify-between gap-3">
            <AlertDescription>{t("draft.viewingOldVersion")}</AlertDescription>
            <Button variant="secondary" size="sm" onClick={() => onSelectVersion(null)}>
              {t("draft.backToLatest")}
            </Button>
          </Alert>
        )}

        {!editMode ? (
          <ContractDocument
            formRequirement={formRequirement}
            title={contractTitle}
            versionNo={versionNo}
            sections={sections}
            previousSections={previousSections}
            scale={documentScale}
          />
        ) : (
          <div className="space-y-4">
            {displayed.map((section, index) => (
              <div
                key={section.key}
                className="rounded-[var(--radius)] border border-stone-200 bg-paper-50 p-4"
              >
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        value={section.title}
                        onChange={(e) => updateSection(index, { title: e.target.value })}
                        placeholder={t("draft.sectionTitlePlaceholder")}
                        className="flex-1 rounded-[var(--radius)] border border-stone-200 bg-paper-50 px-2.5 py-1.5 text-body font-medium text-ink-950 outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600"
                      />
                      <button
                        type="button"
                        onClick={() => moveSection(index, -1)}
                        disabled={index === 0}
                        aria-label={t("draft.moveUp")}
                        className="flex size-8 items-center justify-center rounded-[var(--radius)] text-stone-600 hover:bg-paper-100 disabled:opacity-30"
                      >
                        <ArrowUp className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(index, 1)}
                        disabled={index === displayed.length - 1}
                        aria-label={t("draft.moveDown")}
                        className="flex size-8 items-center justify-center rounded-[var(--radius)] text-stone-600 hover:bg-paper-100 disabled:opacity-30"
                      >
                        <ArrowDown className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(index)}
                        aria-label={t("draft.deleteSection")}
                        className="flex size-8 items-center justify-center rounded-[var(--radius)] text-state-error hover:bg-state-error-surface"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <textarea
                      value={section.body}
                      onChange={(e) => updateSection(index, { body: e.target.value })}
                      placeholder={t("draft.sectionBodyPlaceholder")}
                      rows={5}
                      className="w-full resize-y rounded-[var(--radius)] border border-stone-200 bg-paper-50 px-2.5 py-2 font-[family-name:var(--font-contract)] text-contract text-stone-800 outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600"
                    />
                </div>
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={addSection}>
              <Plus className="size-4" aria-hidden="true" />
              {t("draft.addSection")}
            </Button>
          </div>
        )}

        {findings.length > 0 && !isViewingHistory && (
          <div className="contract-findings mx-auto mt-6 max-w-[794px] rounded-[var(--radius)] border border-stone-200 bg-paper-50 p-4">
            <h3 className="text-card-title font-heading text-ink-950">{t("review.title")}</h3>
            <p className="mt-1 text-helper text-stone-600">{t("review.disclaimer")}</p>
            <ul className="mt-3 space-y-2">
              {findings.map((f) => (
                <li key={f.id} className="flex items-start gap-2 text-body text-stone-800">
                  <span
                    className={cn(
                      "mt-1.5 size-1.5 shrink-0 rounded-full",
                      f.severity === "error" && "bg-state-error",
                      f.severity === "warning" && "bg-state-warning",
                      f.severity === "info" && "bg-stone-400",
                    )}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">
                      {tFindings(FINDING_CODES.includes(f.code as (typeof FINDING_CODES)[number]) ? (f.code as (typeof FINDING_CODES)[number]) : "other")}
                    </span>
                    {f.detail && <span className="text-stone-600"> — {f.detail}</span>}
                    {fix.fixedIds.includes(f.id) && (
                      <span className="mt-1 block text-helper text-stone-600">{t("review.fixRecheck")}</span>
                    )}
                  </span>
                  {/* Ghost, asla primary: ekranın tek birincil aksiyonu alt
                      çubukta (design.md §1/§3). */}
                  {canEdit && isFixable(f) && !fix.fixedIds.includes(f.id) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      onClick={() => fix.onFix(f.id)}
                      disabled={fix.fixingId !== null || fix.locked || reviewing}
                    >
                      {fix.fixingId === f.id ? t("review.fixing") : t("review.fix")}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {fix.error && (
              <p className={cn("mt-3 text-helper", fix.error === "empty" ? "text-stone-600" : "text-state-error")}>
                {t(
                  fix.error === "limit"
                    ? "suggest.limitReached"
                    : fix.error === "stale"
                      ? "review.fixStale"
                      : fix.error === "empty"
                        ? "review.fixEmpty"
                        : "review.fixError",
                )}
              </p>
            )}
          </div>
        )}
        {reviewError && (
          <p className="mt-3 text-helper text-state-error">
            {t(reviewError === "limit" ? "review.limitReached" : "review.error")}
          </p>
        )}

        {!isViewingHistory && <SuggestionPanel state={suggest} />}
      </div>

      {!isViewingHistory && (
        <div className="contract-actions flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-paper-100 p-4">
          {editMode ? (
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={cancelEdit} disabled={saving}>
                {t("draft.cancelEdit")}
              </Button>
              <Button size="sm" onClick={save} disabled={saving}>
                {t("draft.save")}
              </Button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" onClick={startEdit} disabled={!canEdit || sections.length === 0}>
              {t("draft.editToggle")}
            </Button>
          )}

          {!editMode && canEdit && sections.length > 0 && (
            <div className="flex items-center gap-2">
              {/* Madde önerisi her zaman `secondary`: ekranın tek birincil
                  aksiyonu risk kontrolü (taslakta), onay (review'da) ya da
                  PDF'tir (design.md §5/§12). */}
              <Button
                variant="secondary"
                size="sm"
                onClick={suggest.onRun}
                disabled={suggest.running || suggest.applyingId !== null || fix.fixingId !== null}
              >
                {suggest.running
                  ? t("suggest.running")
                  : suggest.items.length > 0
                    ? t("suggest.rerun")
                    : t("suggest.run")}
              </Button>
              <Button
                variant={reviewIsPrimary ? "primary" : "secondary"}
                size="sm"
                onClick={onRunReview}
                disabled={reviewing}
              >
                {reviewing ? t("review.running") : findings.length > 0 ? t("review.rerun") : t("review.run")}
              </Button>
              {canApprove && (
                <Button
                  variant={status === "review" ? "primary" : "secondary"}
                  size="sm"
                  onClick={onApprove}
                  disabled={approving}
                >
                  {t("approve")}
                </Button>
              )}
              {status === "ready" && (
                <>
                  {/* TEK düğme, tek adım: istek atılır, dosya iner. Ayrı bir
                      "oluştur" adımı yok — üretim kullanıcının derdi değil
                      (bkz. contract-workspace.tsx → handleDownloadPdf). */}
                  {requiresExternalForm(formRequirement) ? (
                    /* Belge tek başına geçerlilik için yetmiyor: kullanıcı
                       PDF'i almadan ÖNCE bunu bir kez açıkça okusun. Onay
                       `primary`, `danger` DEĞİL — yıkıcı bir işlem değil, ve
                       ekranın birincil eylemi zaten PDF (design.md §3/§10). */
                    <ConfirmDialog
                      trigger={
                        <Button size="sm" disabled={downloadingPdf}>
                          {pdfButtonLabel}
                        </Button>
                      }
                      title={t("formRequirement.confirm.title")}
                      description={
                        pdfFree
                          ? t(`formRequirement.kinds.${formRequirement}`)
                          : `${t(`formRequirement.kinds.${formRequirement}`)} ${t(
                              subscriptionPriced() ? "formRequirement.confirm.charge" : "formRequirement.confirm.chargeRightsOnly",
                            )}`
                      }
                      confirmLabel={t("formRequirement.confirm.action")}
                      cancelLabel={t("formRequirement.confirm.cancel")}
                      confirmVariant="primary"
                      onConfirm={onDownloadPdf}
                      pending={downloadingPdf}
                    />
                  ) : (
                    <Button size="sm" onClick={onDownloadPdf} disabled={downloadingPdf}>
                      {pdfButtonLabel}
                    </Button>
                  )}
                  {shareSlot}
                </>
              )}
            </div>
          )}
          {status === "ready" && paymentConsentOpen && rightsBalance > 0 && (
            <RightSpendConsent balance={rightsBalance} onProceed={onSpendRight} pending={downloadingPdf} />
          )}
          {status === "ready" && paymentConsentOpen && rightsBalance <= 0 && (
            <RightsPurchaseStep
              onProceed={onProceedToPayment}
              pending={downloadingPdf}
              subscriptionAvailable={subscriptionAvailable}
            />
          )}
          {/* Ayrı sebep, ayrı mesaj: "tekrar deneyin" ödemesi kapalı bir
              ortamda ASLA işe yaramaz; 503 ise sunucunun o anki kapasitesi —
              beklemek işe yarar. */}
          {status === "ready" && pdfError === "paymentUnavailable" && (
            <p className="w-full text-helper text-state-error">{t("pdf.errorPaymentUnavailable")}</p>
          )}
          {status === "ready" && pdfError === "paymentPending" && (
            <p className="w-full text-helper text-stone-600">{t("pdf.paymentPending")}</p>
          )}
          {status === "ready" && pdfError === "busy" && (
            <p className="w-full text-helper text-state-error">{t("pdf.errorBusy")}</p>
          )}
          {status === "ready" && pdfError === "generic" && (
            <p className="w-full text-helper text-state-error">{t("pdf.error")}</p>
          )}
        </div>
      )}
    </div>
  );
}

/** `/refunds` bağlantısı — onay metinlerinde yeni sekmede açılır. */
function RefundsLink({ chunks, newTabLabel }: { chunks: React.ReactNode; newTabLabel: string }) {
  return (
    <Link
      href="/refunds"
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-brand-red-600 hover:text-brand-red-700"
    >
      {chunks}
      <span className="sr-only"> {newTabLabel}</span>
    </Link>
  );
}

/** Satın alma öncesi bilgilendirme maddeleri (MSY m. 5/1, 6/2-a, 6/2-b) — düğmenin hemen üstünde. */
const PURCHASE_INFO_KEYS = [
  "pdf.purchaseInfo.i1",
  "pdf.purchaseInfo.i2",
  "pdf.purchaseInfo.i3",
  "pdf.purchaseInfo.i4",
  "pdf.purchaseInfo.i5",
  "pdf.purchaseInfo.i6",
] as const;

/**
 * Hak SATIN ALMA adımı (kalan hak 0 iken; 2026-10-14). Adet seçilir (varsayılan
 * 1), toplam anında görünür; iki ZORUNLU kutu işaretlenmeden düğme kapalı:
 * (1) satın alma öncesi bilgilendirme ve iade koşulları, (2) haklardan birinin
 * ödeme anında BU sözleşmeye kullanılmasına ve PDF'in hemen sunulmasına onay
 * (anında ifa, MSY m. 15/1-h). Kutular ve bilgilendirme düğmenin HEMEN
 * ÜSTÜNDE. Düğme `secondary` — ekranın tek birincil eylemi hâlâ "PDF indir"
 * (design.md §3).
 *
 * Ayrı bileşen, çünkü kutuların durumu adımla birlikte doğup ölmeli: adım her
 * açıldığında kutular BOŞ başlar, onay önceki bir denemeden devralınmaz.
 *
 * Onay yalnızca burada değil: checkout rotası `consent: true` ve politika
 * sürümü gelmeden ödeme sayfasını açmaz ve onayları kaydeder. Metin değişirse
 * `PDF_CONSENT_POLICY_VERSION` da değişir (src/lib/payments/consent.ts).
 */
function RightsPurchaseStep({
  onProceed,
  pending,
  subscriptionAvailable,
}: {
  onProceed: (quantity: number) => void;
  pending: boolean;
  subscriptionAvailable: boolean;
}) {
  const t = useTranslations("dashboard.contractScreen");
  const [quantity, setQuantity] = React.useState<number | null>(1);
  const [infoConsent, setInfoConsent] = React.useState(false);
  const [immediateConsent, setImmediateConsent] = React.useState(false);
  const newTab = t("pdf.opensInNewTab");

  return (
    <div className="w-full space-y-3 rounded-[var(--radius)] border border-stone-200 bg-paper-50 p-3">
      <div>
        <p className="font-heading text-card-title text-ink-950">{t("pdf.purchaseTitle")}</p>
        <p className="text-helper text-stone-600">{t("pdf.purchaseLead")}</p>
      </div>
      <RightsQuantityPicker id="pdf-rights-quantity" value={quantity} onChange={setQuantity} />
      <ul className="list-disc space-y-1 pl-5 text-helper text-stone-800">
        {PURCHASE_INFO_KEYS.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
      <CheckboxField
        id="pdf-purchase-consent"
        required
        label={t.rich("pdf.purchaseConsentLabel", {
          link: (chunks) => <RefundsLink chunks={chunks} newTabLabel={newTab} />,
        })}
      >
        <Checkbox checked={infoConsent} onCheckedChange={(checked) => setInfoConsent(checked === true)} />
      </CheckboxField>
      <CheckboxField id="pdf-immediate-consent" required label={t("pdf.immediateConsentLabel")}>
        <Checkbox checked={immediateConsent} onCheckedChange={(checked) => setImmediateConsent(checked === true)} />
      </CheckboxField>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => quantity !== null && onProceed(quantity)}
          disabled={quantity === null || !infoConsent || !immediateConsent || pending}
        >
          {t("pdf.purchaseAction", { count: quantity ?? 1 })}
        </Button>
        <p className="text-helper text-stone-600">{t("pdf.redirectNote")}</p>
      </div>
      {subscriptionAvailable && (
        <p className="text-helper text-stone-600">
          {t.rich("pdf.subscriptionHint", {
            link: (chunks) => (
              <Link href="/billing" className="font-medium text-ink-950 underline underline-offset-2">
                {chunks}
              </Link>
            ),
          })}
        </p>
      )}
    </div>
  );
}

/**
 * Havuzdan hak HARCAMA onayı (kalan hak ≥ 1 iken). `RightsPurchaseStep`in
 * kardeşi, aynı kurallarla: kutu işaretlenmeden düğme kapalı, kutu her
 * açılışta boş, düğme `secondary`. Sunucu tarafı kapı spend-right rotasında
 * (`consent: true` + politika sürümü; onay `pdf_payment_consents`e kaydedilir
 * ve harcamaya bağlanır).
 */
function RightSpendConsent({
  balance,
  onProceed,
  pending,
}: {
  balance: number;
  onProceed: () => void;
  pending: boolean;
}) {
  const t = useTranslations("dashboard.contractScreen");
  const [consent, setConsent] = React.useState(false);

  return (
    <div className="w-full space-y-3 rounded-[var(--radius)] border border-stone-200 bg-paper-50 p-3">
      <div>
        <p className="font-heading text-card-title text-ink-950">{t("pdf.spendTitle")}</p>
        <p className="text-helper text-stone-600" data-numeric>
          {t("pdf.spendBalance", { count: balance })}
        </p>
      </div>
      <CheckboxField
        id="pdf-spend-consent"
        required
        label={t.rich("pdf.spendConsentLabel", {
          link: (chunks) => <RefundsLink chunks={chunks} newTabLabel={t("pdf.opensInNewTab")} />,
        })}
      >
        <Checkbox checked={consent} onCheckedChange={(checked) => setConsent(checked === true)} />
      </CheckboxField>
      <Button variant="secondary" size="sm" onClick={onProceed} disabled={!consent || pending}>
        {t("pdf.spendAction")}
      </Button>
    </div>
  );
}

export { DraftPanel };
