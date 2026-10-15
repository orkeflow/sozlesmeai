"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { saveManualSectionsAction, approveContractAction, applySuggestionAction } from "@/actions/contracts";
import { ChatPanel, type ChatErrorKind, type ChatMessage } from "@/components/contracts/chat-panel";
import {
  DraftPanel,
  type Finding,
  type FixState,
  type PdfErrorKind,
  type VersionEntry,
} from "@/components/contracts/draft-panel";
import { SharePanel, type ShareEntry } from "@/components/contracts/share-panel";
import type { Suggestion } from "@/components/contracts/suggestion-panel";
import type { ContractSection } from "@/lib/contracts/schema";
import type { AppLocale } from "@/i18n/routing";
import type { FormRequirement } from "@/lib/contracts/form-requirement";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";

type ContractStatus = "draft" | "review" | "ready" | "shared" | "error";

/** Ödeme sayfasından dönünce webhook'u bekleme: 10 × 2 sn. */
const PAYMENT_CONFIRM_ATTEMPTS = 10;
const PAYMENT_CONFIRM_DELAY_MS = 2000;
/** Checkout rotasının `redirect_url`ine eklediği işaret (bkz. checkout/route.ts). */
const PAYMENT_RETURN_PARAM = "payment";

type TurnEvent =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; input: unknown }
  | { type: "sections"; sections: ContractSection[] }
  /**
   * Yalnızca `propose_contract_type` DB'ye YAZABİLDİĞİNDE yayımlanır — `tool`
   * olayı başarısız araç çağrılarında da akıyor, ondan okumak DB'nin kabul
   * etmediği bir tür için uyarı gösterirdi. `formRequirement` sunucuda
   * sözlükten okunuyor; kod→şekil eşlemesi istemciye kopyalanmıyor.
   */
  | { type: "contract_type"; code: string; formRequirement: FormRequirement | null }
  | { type: "error"; message: string }
  | { type: "done" };

/**
 * design.md §8 — orkestratör. Masaüstünde sohbet/taslak yan yana; mobilde
 * sekmeli tek kolon (§11). Sunucu her yeniden render'da yalnızca BAŞLANGIÇ
 * verisini verir; akış sırasında gelen her şey burada yerel state'e yazılır
 * (router.refresh() KULLANILMAZ — dashboard'daki workspace geçişinde
 * yaşanan istemci önbelleği tuzağını tekrarlamamak için).
 */
/**
 * /review ve /suggest'in ayırt edilebilir başarısızlığı.
 *
 * `limit` = 429 operation_limit_reached: sözleşme başına çalıştırma kotası
 * doldu (operation_limits.per_contract_limit). Tekrar denemek işe YARAMAZ, o
 * yüzden kullanıcıya ayrı bir metin gösterilir — her non-2xx'i tek bir mesaja
 * indirmek bu dosyanın daha önce yaptığı hataydı.
 *
 * 2026-09-20'ye kadar üçüncü bir dal vardı (`unavailable` = 403
 * ai_not_available, şablon katmanı AI kapsamıyordu). Tek fiyata geçişle o
 * yanıt artık hiç üretilmiyor.
 */
type OperationError = "limit" | "generic" | null;

function toOperationError(error: unknown): OperationError {
  if (!(error instanceof Error)) return "generic";
  if (error.message === "operation_limit_reached") return "limit";
  return "generic";
}

/**
 * Sohbetin ayırt edilebilir başarısızlıkları. Bu da boolean DEĞİL: 429
 * (sözleşme başına tur sınırı) "tekrar dene" ile çözülmez. Sohbette ödeme
 * kapısı yok — ödeme yalnızca sözleşmenin ilk PDF'inde.
 */
type ChatError = ChatErrorKind;

function ContractWorkspace({
  contractId,
  contractTitle,
  locale,
  initialStatus,
  canEdit,
  initialMessages,
  initialVersions,
  initialFindings,
  initialShares,
  initialFormRequirement,
  pdfFree,
}: {
  contractId: string;
  contractTitle: string;
  locale: AppLocale;
  initialStatus: ContractStatus;
  canEdit: boolean;
  initialMessages: ChatMessage[];
  initialVersions: VersionEntry[];
  initialFindings: Finding[];
  initialShares: ShareEntry[];
  /** `contract_types.form_requirement`; tür yoksa veya sözlükte değilse null. */
  initialFormRequirement: FormRequirement | null;
  /**
   * Bu sözleşmenin PDF'i ücretsiz mi (ödenmiş sözleşme ya da ücret alınmayan
   * hesap). Yalnızca onay diyaloğundaki ücret cümlesini seçer; kapı sunucuda.
   */
  pdfFree: boolean;
}) {
  const tChat = useTranslations("dashboard.contractScreen.chat");
  const tDraft = useTranslations("dashboard.contractScreen.draft");
  /**
   * Şablondan gelen sözleşmede (actions/templates.ts → /contracts/[id])
   * sohbet BOŞ ama taslak hazırdır — kullanıcıyı boş bir sohbet ekranına
   * değil, az önce doldurduğu belgeye indir. Sohbetle oluşturulan bir
   * sözleşmede her zaman en az bir mesaj olur, orada varsayılan "chat"
   * kalır. Masaüstünde iki panel yan yana olduğu için bu yalnızca mobil
   * sekmeyi etkiler.
   */
  const [mobileTab, setMobileTab] = React.useState<"chat" | "draft">(
    initialMessages.length === 0 && initialVersions.length > 0 ? "draft" : "chat",
  );

  const [messages, setMessages] = React.useState(initialMessages);
  const [streamingText, setStreamingText] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [chatError, setChatError] = React.useState<ChatError>(null);

  const [versions, setVersions] = React.useState(initialVersions);
  const [viewingVersionId, setViewingVersionId] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<ContractStatus>(initialStatus);
  const [saving, setSaving] = React.useState(false);
  const [approving, setApproving] = React.useState(false);

  const [findings, setFindings] = React.useState(initialFindings);
  const [reviewing, setReviewing] = React.useState(false);
  /* Boolean DEĞİL: sözleşme başına çalıştırma sınırına çarpmak ile "tekrar
     dene"lik geçici bir hata kullanıcının yapacağı şey bakımından farklı, ve
     sınıra çarpıldığında tekrar denemenin hiçbir faydası yok. Bu, CLAUDE.md'de
     "her non-2xx'i tek boolean'a indirmek" diye kayıtlı olan hatanın bu iki
     çağrı için kapatılmış hâli. */
  const [reviewError, setReviewError] = React.useState<OperationError>(null);

  /**
   * Öneriler KALICI DEĞİL — DB'de tablosu yok, sayfa yenilenince gider
   * (bkz. 20260913140000_ai_suggestions.sql). Kabul edilen öneri zaten bir
   * sürüm olarak kalıcılaşıyor; reddedilen için saklanacak bir şey yok.
   */
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([]);
  const [suggesting, setSuggesting] = React.useState(false);
  const [suggestError, setSuggestError] = React.useState<OperationError>(null);
  const [suggestApplyError, setSuggestApplyError] = React.useState(false);
  const [applyingSuggestionId, setApplyingSuggestionId] = React.useState<string | null>(null);
  const [fixingFindingId, setFixingFindingId] = React.useState<number | null>(null);
  const [fixError, setFixError] = React.useState<FixState["error"]>(null);
  /** Düzeltmesi taslağa yazılmış bulgular — yanlarında "yeniden kontrol et" notu. */
  const [fixedFindingIds, setFixedFindingIds] = React.useState<number[]>([]);

  /**
   * Sunucudan gelen değer BAŞLANGIÇ değeri: `propose_contract_type` sohbetin
   * ortasında türü değiştirebiliyor ve bu bileşen bilerek `router.refresh()`
   * çağırmıyor. Akıştan gelen `contract_type` olayı burayı günceller, yoksa
   * kullanıcı sözleşmesinin kefalet olduğunu öğrendiği turda uyarıyı GÖREMEZ.
   */
  const [formRequirement, setFormRequirement] = React.useState(initialFormRequirement);

  const [downloadingPdf, setDownloadingPdf] = React.useState(false);
  const [pdfError, setPdfError] = React.useState<PdfErrorKind>(null);
  /** 402'den sonra açılan ödeme öncesi onay adımı (bkz. handleDownloadPdf). */
  const [paymentConsentOpen, setPaymentConsentOpen] = React.useState(false);
  /** 402 gövdesindeki kalan sözleşme hakkı: > 0 ise onay adımı satın alma
   *  yerine "1 hak kullan" olur. */
  const [rightsBalance, setRightsBalance] = React.useState(0);
  /** 402 gövdesi: Aylık Sınırsız satılabilir mi (adımda /billing bağlantısı). */
  const [subscriptionAvailable, setSubscriptionAvailable] = React.useState(false);
  /** Ödeme sayfasından dönüldü, webhook/PDF yoklanıyor — ayrı metin için. */
  const [verifyingPayment, setVerifyingPayment] = React.useState(false);

  const latestSections = versions[0]?.sections ?? [];
  const viewingVersion = versions.find((v) => v.id === viewingVersionId) ?? null;
  const displayedSections = viewingVersion ? viewingVersion.sections : latestSections;

  // Belge başlığı için görüntülenen sürümün numarası; "AI'ın son değiştirdiği"
  // vurgusu için bir öncekinin bölümleri (versions, version_no DESC sıralı).
  const displayedIndex = viewingVersion ? versions.indexOf(viewingVersion) : 0;
  const displayedVersionNo = versions[displayedIndex]?.versionNo ?? 1;
  const previousSections = versions[displayedIndex + 1]?.sections;

  const sendMessage = async (text: string) => {
    // Şablon katmanında AI yok. Düğmeler zaten render edilmiyor; bu satır
    // açık kalmış eski bir sekmenin çift tıkına karşı — sunucu da 403 döner.
    setChatError(null);
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: "user", content: text }]);
    setIsStreaming(true);
    setStreamingText("");

    let assistantText = "";
    let failure: ChatError = null;

    try {
      const res = await fetch(`/api/contracts/${contractId}/turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, locale }),
      });

      /* Gövde AKIŞTAN ÖNCE okunur. Rota hata kodunu (429 operation_limit_reached)
         düz JSON olarak döndürüyor, NDJSON olarak değil — akışa girmeden önce
         bakılmazsa o kod tamamen kayboluyordu. */
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        /* 429 operation_limit_reached ayrı tutulur: /review ve /suggest'te
           olduğu gibi burada da tekrar denemek işe yaramaz (20260919120000). */
        const code = body?.error;
        throw new Error(
          code === "operation_limit_reached" ? code : "no_stream",
        );
      }
      if (!res.body) throw new Error("no_stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as TurnEvent;

          if (event.type === "text") {
            assistantText += event.text;
            setStreamingText(assistantText);
          } else if (event.type === "sections") {
            setVersions((prev) => [
              {
                id: `pending-${Date.now()}`,
                versionNo: (prev[0]?.versionNo ?? 0) + 1,
                source: prev.length === 0 ? "ai_draft" : "ai_edit",
                sections: event.sections,
              },
              ...prev,
            ]);
          } else if (event.type === "contract_type") {
            setFormRequirement(event.formRequirement);
          } else if (event.type === "tool" && event.name === "ask_missing_info") {
            const input = event.input as { questions?: string[] };
            const questions = input.questions ?? [];
            const narrative = questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
            assistantText = assistantText ? `${assistantText}\n\n${narrative}` : narrative;
            setStreamingText(assistantText);
          } else if (event.type === "error") {
            failure = "generic";
          }
        }
      }
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      failure =
        code === "operation_limit_reached" ? "limit"
        : "generic";
    }

    setChatError(failure);
    /* Hiçbir şey akmadan başarısız olan bir turda boş bir asistan balonu
       ("…") bırakma — hata metni zaten altta görünüyor. */
    if (assistantText || !failure) {
      setMessages((prev) => [
        ...prev,
        { id: `local-${Date.now()}-a`, role: "assistant", content: assistantText || "…" },
      ]);
    }
    setIsStreaming(false);
    setStreamingText("");
  };

  const handleSaveSections = async (sections: ContractSection[]) => {
    setSaving(true);
    const result = await saveManualSectionsAction(contractId, sections);
    setSaving(false);
    if (result.error || !result.sections) return false;
    setVersions((prev) => [
      { id: `pending-${Date.now()}`, versionNo: (prev[0]?.versionNo ?? 0) + 1, source: "manual", sections: result.sections! },
      ...prev,
    ]);
    return true;
  };

  const handleRunReview = async () => {
    // Şablon katmanında AI yok. Düğmeler zaten render edilmiyor; bu satır
    // açık kalmış eski bir sekmenin çift tıkına karşı — sunucu da 403 döner.
    setReviewing(true);
    setReviewError(null);
    try {
      const res = await fetch(`/api/contracts/${contractId}/review`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "generic");
      // `id` = `contract_findings.id` — "AI ile onar" bulguyu bununla gösterir.
      setFindings(data.findings as Finding[]);
      setFixedFindingIds([]);
      setFixError(null);
      // Eski bulgulara bağlı, kabul edilmemiş düzeltmeler artık bayat.
      setSuggestions((prev) => prev.filter((s) => s.findingId === undefined));
      setStatus("review");
    } catch (error) {
      setReviewError(toOperationError(error));
    } finally {
      setReviewing(false);
    }
  };

  const handleRunSuggest = async () => {
    // Şablon katmanında AI yok. Düğmeler zaten render edilmiyor; bu satır
    // açık kalmış eski bir sekmenin çift tıkına karşı — sunucu da 403 döner.
    setSuggesting(true);
    setSuggestError(null);
    setSuggestApplyError(false);
    try {
      const res = await fetch(`/api/contracts/${contractId}/suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "generic");
      // Bekleyen bulgu düzeltmeleri genel öneri turunda kaybolmaz.
      setSuggestions((prev) => [
        ...prev.filter((s) => s.findingId !== undefined),
        ...(data.suggestions as Omit<Suggestion, "id" | "findingId">[]).map((s, i) => ({
          ...s,
          id: `${Date.now()}-${i}`,
        })),
      ]);
    } catch (error) {
      setSuggestError(toOperationError(error));
    } finally {
      setSuggesting(false);
    }
  };

  /**
   * Kabul → yeni sürüm. Kalan öneriler listede BIRAKILIR: her biri bağımsız
   * bir bölüm anahtarına yazıyor ve sunucu her seferinde güncel sürümü
   * yeniden okuyor, yani ikinci kabul birincisini ezmez.
   */
  const handleApplySuggestion = async (suggestion: Suggestion) => {
    setApplyingSuggestionId(suggestion.id);
    setSuggestApplyError(false);
    const result = await applySuggestionAction(contractId, {
      sectionKey: suggestion.sectionKey,
      title: suggestion.title,
      body: suggestion.body,
      missing: suggestion.missing,
    });
    setApplyingSuggestionId(null);
    if (result.error || !result.sections) {
      setSuggestApplyError(true);
      return;
    }
    setVersions((prev) => [
      {
        id: `pending-${Date.now()}`,
        versionNo: (prev[0]?.versionNo ?? 0) + 1,
        source: "ai_edit",
        sections: result.sections!,
      },
      ...prev,
    ]);
    setSuggestions((prev) => prev.filter((s) => s.id !== suggestion.id));
    // Bulgu listeden SİLİNMEZ: giderildiğini ancak yeni bir kontrol söyler.
    if (suggestion.findingId !== undefined) {
      const fixedId = suggestion.findingId;
      setFixedFindingIds((prev) => (prev.includes(fixedId) ? prev : [...prev, fixedId]));
    }
  };

  /**
   * "AI ile onar" — tek bulgu için `/suggest` (`findingId`). Dönen öneri
   * listenin BAŞINA eklenir, var olan genel öneriler korunur; kabulü aynı
   * `handleApplySuggestion` yolundan geçer. Kota `ai_suggest` ile ortak.
   */
  const handleFixFinding = async (findingId: number) => {
    setFixingFindingId(findingId);
    setFixError(null);
    setSuggestApplyError(false);
    try {
      const res = await fetch(`/api/contracts/${contractId}/suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, findingId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "generic");
      const items = data.suggestions as Omit<Suggestion, "id" | "findingId">[];
      if (items.length === 0) {
        setFixError("empty");
        return;
      }
      setSuggestions((prev) => [
        ...items.map((s, i) => ({ ...s, id: `fix-${findingId}-${Date.now()}-${i}`, findingId })),
        ...prev.filter((s) => s.findingId !== findingId),
      ]);
    } catch (error) {
      setFixError(
        error instanceof Error && error.message === "stale_findings" ? "stale" : toOperationError(error),
      );
    } finally {
      setFixingFindingId(null);
    }
  };

  const handleDismissSuggestion = (id: string) => {
    setSuggestions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleApprove = async () => {
    setApproving(true);
    const result = await approveContractAction(contractId);
    setApproving(false);
    if (!result.error) setStatus("ready");
  };

  /** Tek PDF isteği. Sonucu, çağıranın ne yapacağını seçebileceği biçimde
   *  döner: 402 ayrı bir sonuç (`payment`), genel hataya karışmaz. */
  const requestPdf = async (): Promise<"ok" | "payment" | "busy" | "generic"> => {
    try {
      // Dil gövdeden gider: bu rota `[locale]` segmentinin dışında, sunucu
      // `hasLocale` ile doğruluyor (bkz. pdf/route.ts). Belge, kullanıcının o
      // an okuduğu ön izlemeyle aynı dilde basılsın diye.
      const res = await fetch(`/api/contracts/${contractId}/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = await res.json();
      /* Sunucu KODU değil, HTTP DURUMU okunuyor: 402 → bu sözleşmenin ilk
         PDF'i bir hak istiyor (gövde kalan hakkı ve aboneliğin satılıp
         satılmadığını taşır; onay adımı buna göre açılır); 503 geçici
         kapasite. */
      if (!res.ok || !data.url) {
        if (res.status === 402) {
          setRightsBalance(typeof data.balance === "number" && data.balance > 0 ? data.balance : 0);
          setSubscriptionAvailable(data.subscriptionAvailable === true);
          return "payment";
        }
        return res.status === 503 ? "busy" : "generic";
      }
      /* İmzalı URL zaten `Content-Disposition: attachment` taşıyor (rota
         `createSignedUrl`e `download` seçeneğini geçiyor), bu yüzden aynı
         sekmede tıklanan bir <a> sayfadan AYRILMAZ, dosyayı indirir. O başlık
         kalkarsa bu düğme sessizce "sekmede önizleme"ye döner.
         `window.open` bilerek kullanılmıyor: await'ten sonra çağrıldığı için
         pop-up engelleyiciye takılır. `download` özniteliği de yok — URL
         çapraz-kökenli (Supabase) ve tarayıcı onu yok sayar; diske düşen adı
         başlığın kendisi taşıyor (bkz. pdfFileName, pdf/route.ts). */
      const link = document.createElement("a");
      link.href = data.url;
      link.rel = "noopener";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      return "ok";
    } catch {
      return "generic";
    }
  };

  /**
   * TEK ADIM: istek at, dönen imzalı URL ile dosyayı indir. Ara bir "oluştur"
   * adımı yok — kullanıcının istediği şey dosyanın inmesi.
   *
   * 402 (bu sözleşmenin ilk PDF'i açılmadı) bir hak gerektiği anlamına gelir:
   * zorunlu onay adımı açılır — kalan hak varsa "1 hak kullan"
   * (handleSpendRight), yoksa satın alma (handleProceedToPayment). Ücretsiz
   * geçen yollar (açılmış sözleşmenin sonraki PDF'i, etkin abonelik, muaf
   * hesap) 402 almadığı için onayı hiç görmez.
   *
   * URL BİLEREK ÖNBELLEĞE ALINMIYOR. İkinci tıklama rotaya yeniden gider;
   * ücret açısından güvenli, çünkü rota ödenmiş sözleşmede ikinci kez ödeme
   * istemiyor. İmzalı URL 300 sn sonra ölüyor ve süresi dolmuş bir bağlantı
   * PDF yerine Supabase'in hata gövdesini indirirdi.
   */
  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError(null);
    setPaymentConsentOpen(false);
    try {
      const result = await requestPdf();
      if (result === "payment") {
        setPaymentConsentOpen(true);
      } else if (result !== "ok") {
        setPdfError(result);
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  /**
   * Sözleşme ekranından hak satın almanın TEK yeri — yalnızca onay kutuları
   * işaretlendikten sonra çağrılır (düğme o zamana kadar kapalı, bkz.
   * draft-panel.tsx).
   *
   * Checkout rotası onayları KAYDEDER ve Lemon Squeezy'de `quantity` adetlik
   * ödeme sayfasını oluşturur (onay `consent: true` + politika sürümü olmadan
   * sunucu reddeder); tarayıcı o sayfaya yönlenir. Ödeme gelince haklardan
   * biri bu sözleşmeye harcanır. Dönüş `?payment=return` ile bu ekrana olur
   * (bkz. aşağıdaki efekt).
   */
  const handleProceedToPayment = async (quantity: number) => {
    setPdfError(null);
    setDownloadingPdf(true);
    let leaving = false;
    try {
      const res = await fetch(`/api/contracts/${contractId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity, consent: true, policyVersion: PDF_CONSENT_POLICY_VERSION, locale }),
      });

      if (res.status === 409) {
        // Başka bir sekmede ödenmiş: doğrudan indir.
        setPaymentConsentOpen(false);
        const result = await requestPdf();
        if (result !== "ok") setPdfError(result === "payment" ? "generic" : result);
        return;
      }
      const data = (await res.json().catch(() => null)) as { checkoutUrl?: string } | null;
      if (!res.ok || !data?.checkoutUrl) {
        setPaymentConsentOpen(false);
        setPdfError(res.status === 503 ? "paymentUnavailable" : "generic");
        return;
      }
      leaving = true;
      window.location.assign(data.checkoutUrl);
    } catch {
      setPdfError("generic");
    } finally {
      // Sayfadan ayrılırken düğme "Hazırlanıyor"da kalsın; çift tıklama yeni bir checkout açmasın.
      if (!leaving) setDownloadingPdf(false);
    }
  };

  /**
   * Havuzdan bir sözleşme hakkı harcar (kalan hak ≥ 1 iken onay adımının
   * düğmesi). Rota onayı kaydeder ve `spend_contract_right` bu sözleşmeye bir
   * ödeme satırı yazar; ardından PDF normal yoldan istenir.
   *
   * 402: havuz bu arada bitti (başka bir sözleşme, başka sekme) — adım açık
   * kalır ve satın almaya döner (kalan 0). 409: sözleşme zaten açılmış,
   * doğrudan indir.
   */
  const handleSpendRight = async () => {
    setPdfError(null);
    setDownloadingPdf(true);
    try {
      const res = await fetch(`/api/contracts/${contractId}/spend-right`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: true, policyVersion: PDF_CONSENT_POLICY_VERSION }),
      });
      if (res.status === 402) {
        setRightsBalance(0);
        return;
      }
      setPaymentConsentOpen(false);
      if (!res.ok && res.status !== 409) {
        setPdfError("generic");
        return;
      }
      const result = await requestPdf();
      if (result !== "ok") setPdfError(result === "payment" ? "generic" : result);
    } catch {
      setPdfError("generic");
    } finally {
      setDownloadingPdf(false);
    }
  };

  /**
   * Ödeme sayfasından dönüş. Ödemeyi sözleşmeye yazan şey Lemon Squeezy'nin
   * webhook'u ve kullanıcının geri dönüşünden birkaç saniye sonra gelebilir;
   * o yüzden 402 kısa bir süre tekrar denenir. Süre dolarsa kullanıcıya PDF'in
   * birazdan hazır olacağı söylenir — "ödeme alınamadı" demek yanlış olurdu
   * (ödeme sayfası kapatılıp dönülmüşse de aynı cümle doğru kalır).
   *
   * Dönüş işareti ilk iş adresten silinir: yenileme ya da geri tuşu yoklamayı
   * tekrarlatmaz. Ref, StrictMode'un çift efektini tek çalıştırmaya indirir.
   */
  const paymentReturnHandled = React.useRef(false);
  React.useEffect(() => {
    if (paymentReturnHandled.current) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get(PAYMENT_RETURN_PARAM) !== "return") return;
    paymentReturnHandled.current = true;
    url.searchParams.delete(PAYMENT_RETURN_PARAM);
    window.history.replaceState(window.history.state, "", url.toString());
    if (initialStatus !== "ready") return;

    void (async () => {
      setDownloadingPdf(true);
      setVerifyingPayment(true);
      try {
        for (let attempt = 0; attempt < PAYMENT_CONFIRM_ATTEMPTS; attempt++) {
          const result = await requestPdf();
          if (result === "ok") return;
          if (result !== "payment") {
            setPdfError(result);
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, PAYMENT_CONFIRM_DELAY_MS));
        }
        setPdfError("paymentPending");
      } finally {
        setDownloadingPdf(false);
        setVerifyingPayment(false);
      }
    })();
    // Yalnızca ilk yüklemede: dönüş işareti bir kez okunur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-[70dvh] min-h-[520px] flex-col overflow-hidden rounded-[var(--radius)] border border-stone-200 lg:h-[78dvh] lg:flex-row">
      {/* Sekme çubuğu yalnızca iki panel varken anlamlı; şablon yolunda tek
          kolon var, sekme göstermek olmayan bir panele işaret ederdi. */}
      <div className="contract-chat flex border-b border-stone-200 bg-paper-50 lg:hidden">
        {(["chat", "draft"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={
              mobileTab === tab
                ? "flex-1 border-b-2 border-brand-red-600 py-2.5 text-center text-body font-medium text-ink-950"
                : "flex-1 border-b-2 border-transparent py-2.5 text-center text-body text-stone-600"
            }
          >
            {tab === "chat" ? tChat("title") : tDraft("title")}
          </button>
        ))}
      </div>

      <div className={`contract-chat min-h-0 lg:w-2/5 lg:shrink-0 ${mobileTab === "chat" ? "flex-1" : "hidden lg:flex"}`}>
        <ChatPanel
          messages={messages}
          streamingText={streamingText}
          isStreaming={isStreaming}
          error={chatError}
          disabled={!canEdit}
          onSend={sendMessage}
        />
      </div>

      <div className={`min-h-0 flex-1 ${mobileTab === "draft" ? "flex-1" : "hidden lg:flex"}`}>
        <DraftPanel
          status={status}
          contractTitle={contractTitle}
          versionNo={displayedVersionNo}
          previousSections={previousSections}
          sections={displayedSections}
          versions={versions}
          viewingVersionId={viewingVersionId}
          onSelectVersion={setViewingVersionId}
          canEdit={canEdit}
          onSaveSections={handleSaveSections}
          saving={saving}
          findings={findings}
          onRunReview={handleRunReview}
          reviewing={reviewing}
          reviewError={reviewError}
          fix={{
            fixingId: fixingFindingId,
            error: fixError,
            fixedIds: fixedFindingIds,
            locked: suggesting || applyingSuggestionId !== null,
            onFix: handleFixFinding,
          }}
          suggest={{
            items: suggestions,
            running: suggesting,
            error: suggestError,
            applyError: suggestApplyError,
            applyingId: applyingSuggestionId,
            onRun: handleRunSuggest,
            onApply: handleApplySuggestion,
            onDismiss: handleDismissSuggestion,
          }}
          onApprove={handleApprove}
          approving={approving}
          shareSlot={
            <SharePanel
              contractId={contractId}
              locale={locale}
              status={status}
              canEdit={canEdit}
              initialShares={initialShares}
            />
          }
          onDownloadPdf={handleDownloadPdf}
          downloadingPdf={downloadingPdf}
          formRequirement={formRequirement}
          pdfError={pdfError}
          pdfFree={pdfFree}
          paymentConsentOpen={paymentConsentOpen}
          rightsBalance={rightsBalance}
          subscriptionAvailable={subscriptionAvailable}
          onSpendRight={handleSpendRight}
          onProceedToPayment={handleProceedToPayment}
          verifyingPayment={verifyingPayment}
        />
      </div>
    </div>
  );
}

export { ContractWorkspace };
