"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link } from "@/i18n/navigation";
import { approxTryFromUsdLabel } from "@/lib/payments/try-display";

/** Satıcının (MoR) alıcı koşulları — cayma hakkı onayı burada alınıyor. */
const CREEM_BUYER_TERMS_URL = "https://www.creem.io/buyer-terms";

/**
 * Ödeme penceresinin fazları. `confirm`: ödeme öncesi özet ve bilgilendirme;
 * tek düğme kullanıcıyı Creem'in kendi ödeme sayfasına götürür.
 * `confirming`: Creem ödemeden sonra bu sözleşmenin sayfasına geri yönlendirdi,
 * webhook'un krediyi yazması ve PDF'in basılması bekleniyor. `slow`: bekleme
 * penceresi doldu, webhook henüz gelmedi — "yüklendi" DEMİYORUZ, çünkü bunu
 * bilmiyoruz.
 */
export type PdfCheckoutPhase = "confirm" | "confirming" | "slow";

/**
 * PDF'TE ÖDEME — sözleşme ekranının "PDF indir" düğmesi 402 aldığında açılır.
 *
 * YÖNLENDİRME AKIŞI (2026-09-29): kart formu artık bu pencerede değil,
 * Creem'in barındırdığı sayfada. Gömülü `CreemCheckoutInline` sürümü
 * (5a7cc75) CLAUDE.md'nin çıkış koşulu karşılanmadan canlıya çıkamayacağı için
 * geri alındı — gerekçe ve geri getirme yolu docs/payments-creem.md'de.
 *
 * Pencere yine de kalıyor, çünkü yönlendirmeden ÖNCE söylenmesi gereken bir
 * şey var: cayma hakkının PDF teslimiyle bittiği (MSY m.5 ön bilgilendirme).
 * Onayın kendisi Creem'in Alıcı Koşulları'nda; satıcı o (bkz.
 * docs/payments-creem.md "Withdrawal consent is Creem's").
 *
 * Durum BU bileşende değil, çağıranda (contract-workspace.tsx): dönüşte
 * yapılacak iş PDF'i yeniden istemek, o da orada yaşıyor.
 */
export function PdfCheckoutDialog({
  checkoutUrl,
  phase,
  onClose,
}: {
  checkoutUrl: string | null;
  phase: PdfCheckoutPhase | null;
  onClose: () => void;
}) {
  const t = useTranslations("dashboard.contractScreen.pdf.checkout");
  /* Fiyatın tek gösterim kaynağı landing'deki etiket — üçüncü bir kopya
     açılmıyor (bkz. CLAUDE.md "Why $6.49"). */
  const tp = useTranslations("pricing");
  const tc = useTranslations("currency");

  const price = tp("tier.price");
  const tryAmount = approxTryFromUsdLabel(price);

  return (
    <Dialog open={phase !== null} onOpenChange={(next) => !next && onClose()}>
      {/* ⚠️ Buraya tipografi sınıfı yazma: `cn` projenin `text-body`/
          `text-helper` ölçeğini tanımıyor ve sessizce siliyor. */}
      <DialogContent className="flex w-[calc(100vw-2rem)] max-w-[33rem] flex-col gap-4 p-4 sm:w-full sm:p-6">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="flex items-baseline justify-between gap-2 border-b border-stone-200 pb-3">
          <span className="text-body font-medium text-ink-950">{t("item")}</span>
          <span className="text-right">
            <span className="block text-body text-ink-950" data-numeric>
              {price}
            </span>
            {tryAmount !== null && (
              <span className="block text-helper text-stone-600" data-numeric>
                {tc("approxTry", { amount: tryAmount })}
              </span>
            )}
          </span>
        </div>

        {phase === "confirm" && checkoutUrl && (
          <>
            {/* Ödeme ÖNCESİ bilgilendirme: düğmenin ÜSTÜNDE, ödemeye
                geçmeden okunacak yerde. */}
            <p className="text-helper text-stone-600">
              {t.rich("withdrawalNotice", {
                creem: (chunks) => (
                  <a
                    href={CREEM_BUYER_TERMS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-ink-950"
                  >
                    {chunks}
                  </a>
                ),
                refunds: (chunks) => (
                  <Link
                    href="/terms#refunds"
                    target="_blank"
                    className="underline underline-offset-2 hover:text-ink-950"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
            <p className="text-helper text-stone-600">{tc("note")}</p>
            {/* Düz bir bağlantı, aynı sekmede: `window.location` ya da
                `window.open` gerekmiyor, pop-up engelleyiciye takılacak bir
                await de yok — adres pencere açılmadan önce alındı. Dönüş
                adresi (`success_url`) bu sözleşmenin sayfası. */}
            <Button asChild className="w-full sm:w-auto sm:self-end">
              <a href={checkoutUrl}>{t("proceed")}</a>
            </Button>
          </>
        )}

        {phase === "confirming" && <p className="text-body text-stone-600">{t("confirming")}</p>}
        {phase === "slow" && <p className="text-body text-stone-600">{t("slow")}</p>}
      </DialogContent>
    </Dialog>
  );
}
