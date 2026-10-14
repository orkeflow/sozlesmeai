"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";

import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxField } from "@/components/ui/checkbox-field";
import type { DocumentPackCode } from "@/lib/billing/price";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";

/** Paket ödeme sayfasından dönüş işareti (bkz. api/document-packs/checkout). */
const PACK_RETURN_PARAM = "pack";
/** Webhook'u bekleme: 5 × 2 sn `router.refresh()`. */
const PACK_CONFIRM_ATTEMPTS = 5;
const PACK_CONFIRM_DELAY_MS = 2000;

/** Satın alma öncesi bilgilendirme maddeleri — tam yol (bkz. pricing-section `FEATURE_KEYS`). */
const BEFORE_BUY_KEYS = ["beforeBuy.i1", "beforeBuy.i2", "beforeBuy.i3", "beforeBuy.i4", "beforeBuy.i5"] as const;

export type DocumentsCardPack = {
  code: DocumentPackCode;
  documents: number;
  /** Ekrandaki biçimde ("1.270"); rakamlar `DOCUMENT_PACKS`ten. */
  price: string;
  perDocument: string;
};

/**
 * Ayarlar → "Belgelerin" (belge paketleri, 2026-10-14). Kalan belge hakkı ve
 * iki paket. Kalan sayı tek havuzdur — paketlerin ayrı bakiyesi gösterilmez
 * (sahibin kararı).
 *
 * Düğmeler `secondary`: kırmızı değil (bu sayfanın birincil eylemi yok, ödeme
 * bir ayar değil). Ödeme sayfası sunucuda oluşturulur; tarayıcı oraya
 * yönlenir ve `?pack=return#documents` ile döner. Dönüş hiçbir hak açmaz:
 * hakkı webhook yazar; kart birkaç kez yenilenir, sayı değişince durur.
 *
 * SATIN ALMA ÖNCESİ BİLGİLENDİRME (MSY m. 7/1, /lawyer 2026-10-14-belge-paketleri.md
 * Q3): "Satın almadan önce" bloğu ve kaydedilen bir onay kutusu düğmelerin
 * ÜSTÜNDE durur; kutu her açılışta boş, işaretlenmeden düğmeler kapalı. Rota
 * `consent: true` + `PDF_CONSENT_POLICY_VERSION` olmadan niyet satırı yazmaz
 * (onay o satıra kaydedilir).
 *
 * `canBuy` false (izleyici rolü) ise düğme yok. Muaf hesapta kart hiç
 * çizilmez (sayfa karar verir).
 */
export function DocumentsCard({
  workspaceId,
  balance,
  packs,
  canBuy,
  packsAvailable,
  returning,
}: {
  workspaceId: string;
  /** null: okunamadı — sayı yerine hiçbir şey (yanlış bir 0 göstermektense). */
  balance: number | null;
  packs: DocumentsCardPack[];
  canBuy: boolean;
  /** Paket varyantları yapılandırılmış mı; değilse düğmeler yerine not. */
  packsAvailable: boolean;
  /** Ödeme sayfasından dönüldü (`?pack=return`, sayfa okur): kart "işleniyor" ile açılır. */
  returning: boolean;
}) {
  const t = useTranslations("dashboard.pages.settings.documents");
  const locale = useLocale();
  const router = useRouter();

  const [pendingPack, setPendingPack] = React.useState<DocumentPackCode | null>(null);
  const [error, setError] = React.useState<"unavailable" | "generic" | null>(null);
  const [confirming, setConfirming] = React.useState(returning);
  const [consent, setConsent] = React.useState(false);
  const purchasable = canBuy && packsAvailable;

  /* Dönüş: işaret adresten silinir (yenileme yoklamayı tekrarlatmaz), kart
     birkaç kez yenilenir. "İşleniyor" `returning` ile ilk çizimde açık gelir;
     sayı değişince (aşağıdaki efekt) ya da deneme bitince kapanır — webhook
     yönlendirmeden önce geldiyse sayı zaten yenidir ve değişmez, o yüzden
     deneme sonu da kapatır.

     Efekt YALNIZCA İLK YÜKLEMEDE: `replaceState` + `router.refresh()` sonrası
     sunucu `returning=false` gönderir; efekt prop'a bağlı olsaydı temizliği
     zamanlayıcıyı ilk denemede silerdi. StrictMode'un çift efekti güvenli:
     temizlik zamanlayıcıyı siler, ikinci çalışma yeniden kurar. */
  const startBalance = React.useRef(balance);
  const pollTimer = React.useRef<number | null>(null);
  const stopPolling = React.useCallback(() => {
    if (pollTimer.current !== null) window.clearInterval(pollTimer.current);
    pollTimer.current = null;
  }, []);
  React.useEffect(() => {
    if (!returning) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(PACK_RETURN_PARAM);
    window.history.replaceState(window.history.state, "", url.toString());

    let attempt = 0;
    pollTimer.current = window.setInterval(() => {
      attempt += 1;
      router.refresh();
      if (attempt >= PACK_CONFIRM_ATTEMPTS) {
        stopPolling();
        setConfirming(false);
      }
    }, PACK_CONFIRM_DELAY_MS);
    return stopPolling;
    // Yalnızca ilk yüklemede: dönüş işareti bir kez okunur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (confirming && balance !== startBalance.current) {
      stopPolling();
      setConfirming(false);
    }
  }, [balance, confirming, stopPolling]);

  const buy = async (pack: DocumentPackCode) => {
    setError(null);
    setPendingPack(pack);
    let leaving = false;
    try {
      const res = await fetch("/api/document-packs/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, pack, consent: true, policyVersion: PDF_CONSENT_POLICY_VERSION, locale }),
      });
      const data = (await res.json().catch(() => null)) as { checkoutUrl?: string } | null;
      if (!res.ok || !data?.checkoutUrl) {
        setError(res.status === 503 ? "unavailable" : "generic");
        return;
      }
      leaving = true;
      window.location.assign(data.checkoutUrl);
    } catch {
      setError("generic");
    } finally {
      // Sayfadan ayrılırken düğme kapalı kalsın; çift tıklama ikinci bir ödeme sayfası açmasın.
      if (!leaving) setPendingPack(null);
    }
  };

  return (
    <Card id="documents" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {balance !== null && (
          <p className="text-body text-ink-950" data-numeric>
            {t("balance", { count: balance })}
          </p>
        )}
        {confirming && <p className="text-helper text-stone-600">{t("confirming")}</p>}

        {purchasable && (
          <div className="space-y-3 rounded-[var(--radius)] border border-stone-200 bg-paper-50 p-3">
            <p className="text-body font-semibold text-ink-950">{t("beforeBuy.title")}</p>
            <ul className="list-disc space-y-1.5 pl-5">
              {BEFORE_BUY_KEYS.map((key) => (
                <li key={key} className="text-helper leading-relaxed text-stone-800">
                  {t(key)}
                </li>
              ))}
            </ul>
            <CheckboxField
              id="pack-purchase-consent"
              required
              label={t.rich("consentLabel", {
                link: (chunks) => (
                  <Link
                    href="/refunds"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-red-600 hover:text-brand-red-700"
                  >
                    {chunks}
                    <span className="sr-only"> {t("opensInNewTab")}</span>
                  </Link>
                ),
              })}
            >
              <Checkbox checked={consent} onCheckedChange={(checked) => setConsent(checked === true)} />
            </CheckboxField>
          </div>
        )}

        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {packs.map((pack) => (
            <li key={pack.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-body font-semibold text-ink-950">{t(`packs.${pack.code}`)}</p>
                <p className="text-helper text-stone-600" data-numeric>
                  {t("packLine", { documents: pack.documents, price: pack.price, perDocument: pack.perDocument })}
                </p>
              </div>
              {purchasable && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => buy(pack.code)}
                  disabled={!consent || pendingPack !== null}
                >
                  {pendingPack === pack.code ? t("redirecting") : t("buy")}
                </Button>
              )}
            </li>
          ))}
        </ul>

        {!packsAvailable && <p className="text-helper text-stone-600">{t("unavailable")}</p>}
        {error === "unavailable" && <p className="text-helper text-state-error">{t("unavailable")}</p>}
        {error === "generic" && <p className="text-helper text-state-error">{t("error")}</p>}

        <p className="text-helper text-stone-600">
          {t.rich("note", {
            link: (chunks) => (
              <Link
                href="/refunds"
                className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      </CardContent>
    </Card>
  );
}
