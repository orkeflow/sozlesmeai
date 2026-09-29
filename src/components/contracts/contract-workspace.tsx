"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { saveManualSectionsAction, approveContractAction, applySuggestionAction } from "@/actions/contracts";
import { ChatPanel, type ChatErrorKind, type ChatMessage } from "@/components/contracts/chat-panel";
import { DraftPanel, type Finding, type PdfErrorKind, type VersionEntry } from "@/components/contracts/draft-panel";
import { SharePanel, type ShareEntry } from "@/components/contracts/share-panel";
import { PdfCheckoutDialog, type PdfCheckoutPhase } from "@/components/billing/pdf-checkout-dialog";
import type { Suggestion } from "@/components/contracts/suggestion-panel";
import type { ContractSection } from "@/lib/contracts/schema";
import type { AppLocale } from "@/i18n/routing";
import type { FormRequirement } from "@/lib/contracts/form-requirement";

/**
 * Ödeme sonrası PDF'i yeniden isteme penceresi: 2 sn arayla en çok 8 kez,
 * ~16 sn. Webhook tipik olarak bir saniyenin altında geliyor (2026-09-23
 * canlı doğrulaması); bu pencere gecikmeli teslimata tolerans, garanti değil.
 */
const PAYMENT_POLL_INTERVAL_MS = 2000;
const PAYMENT_POLL_ATTEMPTS = 8;

type ContractStatus = "draft" | "review" | "ready" | "shared" | "error";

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
 * doldu (operation_costs.per_contract_limit). Tekrar denemek işe YARAMAZ, o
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
 * (sözleşme başına tur sınırı) "tekrar dene" ile çözülmez. 402 artık yok —
 * bakiye kapısı 2026-09-26'da kalktı (ödeme PDF'te).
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
  pdfCredits,
  returnedFromCheckout,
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
   * PDF'in kredi maliyeti (`operation_costs.credits`, sunucuda okunuyor).
   * `null` = okunamadı; o zaman ücret cümlesi hiç gösterilmez — eksik bir
   * uyarı, yanlış bir rakamdan iyidir.
   */
  pdfCredits: number | null;
  /** Creem ödeme sayfasından `checkout_id` ile dönüldü: PDF bekleme fazıyla
   *  açılır (sayfa `searchParams`ten okur). */
  returnedFromCheckout: boolean;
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

  /**
   * Sunucudan gelen değer BAŞLANGIÇ değeri: `propose_contract_type` sohbetin
   * ortasında türü değiştirebiliyor ve bu bileşen bilerek `router.refresh()`
   * çağırmıyor. Akıştan gelen `contract_type` olayı burayı günceller, yoksa
   * kullanıcı sözleşmesinin kefalet olduğunu öğrendiği turda uyarıyı GÖREMEZ.
   */
  const [formRequirement, setFormRequirement] = React.useState(initialFormRequirement);

  const [downloadingPdf, setDownloadingPdf] = React.useState(false);
  const [pdfError, setPdfError] = React.useState<PdfErrorKind>(null);
  const [checkoutUrl, setCheckoutUrl] = React.useState<string | null>(null);
  const [checkoutPhase, setCheckoutPhase] = React.useState<PdfCheckoutPhase | null>(
    returnedFromCheckout ? "confirming" : null,
  );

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

      /* Gövde AKIŞTAN ÖNCE okunur. Rota hata kodunu (402 insufficient_credits)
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
      setFindings(
        (data.findings as { code: string; severity: "info" | "warning" | "error"; sectionKey: string | null; detail: string }[]).map(
          (f, i) => ({ id: i, code: f.code, severity: f.severity, sectionKey: f.sectionKey, detail: f.detail }),
        ),
      );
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
      setSuggestions(
        (data.suggestions as Omit<Suggestion, "id">[]).map((s, i) => ({
          ...s,
          id: `${Date.now()}-${i}`,
        })),
      );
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

  /**
   * TEK ADIM: istek at, dönen imzalı URL ile dosyayı indir. Eskiden bu akış
   * iki tıklamaydı — "PDF oluştur" URL'i state'e yazıyor, ayrı bir "İndir"
   * düğmesi beliriyordu. Ara durak kullanıcı için anlamsızdı: istediği şey
   * dosyanın inmesi, bir sunucu işinin tetiklenmesi değil.
   *
   * URL BİLEREK ÖNBELLEĞE ALINMIYOR. İkinci tıklama rotaya yeniden gider;
   * ücret açısından güvenli, çünkü idempotency anahtarı sözleşmeye sabit
   * (`pdf:<id>`) ve ikinci indirme ücretsiz geçer. URL'i tutmanın bedeli ise
   * sessiz bir bozulma olurdu: imzalı URL 300 sn sonra ölüyor ve süresi
   * dolmuş bir bağlantı kullanıcıya PDF yerine Supabase'in hata gövdesini
   * indirirdi. Karşılığında ödenen: aynı sözleşme için ikinci bir render.
   */
  /** Tek PDF isteği. Sonucu, çağıranın ne yapacağını seçebileceği biçimde
   *  döner: 402 artık bir hata değil, ödeme penceresini açma işareti. */
  const requestPdf = React.useCallback(async (): Promise<"ok" | "payment" | "busy" | "generic"> => {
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
      /* Sunucu KODU değil, HTTP DURUMU okunuyor: 402 → bu sözleşmenin bedeli
         henüz ödenmedi (PDF'te ödeme, 2026-09-26); 503 geçici kapasite. */
      if (!res.ok || !data.url) {
        return res.status === 402 ? "payment" : res.status === 503 ? "busy" : "generic";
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
  }, [contractId, locale]);

  /**
   * Ödeme penceresini açar: sunucudan bu sözleşme için bir Creem checkout
   * adresi ister. 409 `already_paid`, bakiyenin ya da önceki bir tahsilatın
   * bu PDF'i zaten karşıladığı demek — o durumda PDF doğrudan yeniden istenir.
   */
  const startCheckout = async () => {
    try {
      const res = await fetch("/api/credits/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId, locale }),
      });
      if (res.status === 409) {
        const retry = await requestPdf();
        if (retry !== "ok") setPdfError(retry === "busy" ? "busy" : "generic");
        return;
      }
      const data = (await res.json().catch(() => null)) as { url?: string } | null;
      if (!res.ok || !data?.url) {
        setPdfError(
          res.status === 403 ? "paymentForbidden" : res.status === 503 ? "paymentUnavailable" : "generic",
        );
        return;
      }
      setCheckoutUrl(data.url);
      setCheckoutPhase("confirm");
    } catch {
      setPdfError("generic");
    }
  };

  /**
   * TEK ADIM: istek at, dönen imzalı URL ile dosyayı indir. Bu sözleşmenin
   * bedeli henüz ödenmediyse (402) aynı tıklama ödeme penceresini açar;
   * ödeme bitince PDF kendiliğinden iner.
   *
   * URL BİLEREK ÖNBELLEĞE ALINMIYOR. İkinci tıklama rotaya yeniden gider;
   * ücret açısından güvenli, çünkü idempotency anahtarı sözleşmeye sabit
   * (`pdf:<id>`) ve rota ücreti alınmış sözleşmede ödeme istemiyor. URL'i
   * tutmanın bedeli sessiz bir bozulma olurdu: imzalı URL 300 sn sonra ölüyor.
   */
  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError(null);
    try {
      const result = await requestPdf();
      if (result === "payment") {
        await startCheckout();
      } else if (result !== "ok") {
        setPdfError(result);
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  /* Creem'den DÖNÜŞ: `success_url` bu sözleşmenin sayfası ve Creem sonuna
     `checkout_id`, `order_id`, `signature`… ekliyor; sayfa bunu görüp
     `returnedFromCheckout` geçiyor ve faz "confirming" ile başlıyor. Aşağıdaki
     yoklama PDF'i webhook krediyi yazınca indirir. Parametre hiçbir şey
     KANITLAMAZ (imzası doğrulanmıyor, bkz. docs/payments-creem.md) —
     yalnızca "bekle" der; krediyi yine webhook yazar, PDF'i yine 402/200
     belirler.
     Adres `history.replaceState` ile temizlenir: yenilemede yoklama yeniden
     başlamasın. `router.replace` DEĞİL — bu bileşen bilerek yeniden
     render/refresh tetiklemiyor. */
  React.useEffect(() => {
    if (!returnedFromCheckout) return;
    window.history.replaceState(null, "", window.location.pathname);
  }, [returnedFromCheckout]);

  const closeCheckout = () => {
    setCheckoutPhase(null);
    setCheckoutUrl(null);
  };

  /* Ödeme sonrası: webhook krediyi yazana kadar PDF'i yeniden iste. 402
     "henüz yazılmadı" demek; başka bir sonuç döngüyü bitirir. Pencere
     kapatılırsa ya da bileşen sökülürse `cancelled` döngüyü durdurur. */
  React.useEffect(() => {
    if (checkoutPhase !== "confirming") return;
    let cancelled = false;
    (async () => {
      for (let attempt = 0; attempt < PAYMENT_POLL_ATTEMPTS; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, PAYMENT_POLL_INTERVAL_MS));
        if (cancelled) return;
        const result = await requestPdf();
        if (cancelled) return;
        if (result === "payment") continue;
        setCheckoutPhase(null);
        setCheckoutUrl(null);
        if (result !== "ok") setPdfError(result);
        return;
      }
      if (!cancelled) setCheckoutPhase("slow");
    })();
    return () => {
      cancelled = true;
    };
  }, [checkoutPhase, requestPdf]);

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
          pdfCredits={pdfCredits}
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
        />
      </div>
      <PdfCheckoutDialog
        checkoutUrl={checkoutUrl}
        phase={checkoutPhase}
        onClose={closeCheckout}
      />
    </div>
  );
}

export { ContractWorkspace };
