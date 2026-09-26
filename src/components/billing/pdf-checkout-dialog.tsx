"use client";

import { useLocale, useTranslations } from "next-intl";
import { CreemCheckoutInline } from "@creem_io/react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { approxTryFromUsdLabel } from "@/lib/payments/try-display";

/**
 * Ödeme penceresinin fazları. `paying`: Creem'in kart formu açık.
 * `confirming`: Creem ödemeyi bitirdi, webhook'un krediyi yazması ve PDF'in
 * basılması bekleniyor. `slow`: bekleme penceresi doldu, webhook henüz
 * gelmedi — "yüklendi" DEMİYORUZ, çünkü bunu bilmiyoruz.
 */
export type PdfCheckoutPhase = "paying" | "confirming" | "slow";

/**
 * PDF'TE ÖDEME (2026-09-26) — sözleşme ekranının "PDF indir" düğmesi 402
 * aldığında açılır. Eski `/settings` kredi yükleme kutusunun (paket seçimi)
 * yerini alıyor: satılan tek ürün bu sözleşmenin PDF'i.
 *
 * Durum BU bileşende değil, çağıranda (contract-workspace.tsx): ödeme
 * bittikten sonra yapılacak iş PDF'i yeniden istemek, o da orada yaşıyor.
 *
 * Kart alanları Creem'in origin'inde — merchant of record o, kart verisi bu
 * uygulamaya hiç uğramıyor. Krediyi yazan tek yer `checkout.completed`
 * webhook'u; `onComplete` yalnızca ekran içindir.
 *
 * ⚠️ `onComplete` KARARLI OLMALI: CreemCheckoutInline'ın effect'i
 * `[checkoutUrl, theme, locale]`e bağlı ve ilk verilen kapanışı ömrü boyunca
 * tutuyor. Çağıran onu boş bağımlılıklı bir `useCallback` ile vermeli.
 */
export function PdfCheckoutDialog({
  checkoutUrl,
  phase,
  onComplete,
  onClose,
}: {
  checkoutUrl: string | null;
  phase: PdfCheckoutPhase | null;
  onComplete: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("dashboard.contractScreen.pdf.checkout");
  /* Fiyatın tek gösterim kaynağı landing'deki etiket — üçüncü bir kopya
     açılmıyor (bkz. CLAUDE.md "Why $6.49"). */
  const tp = useTranslations("pricing");
  const tc = useTranslations("currency");
  const locale = useLocale();

  const price = tp("tier.price");
  const tryAmount = approxTryFromUsdLabel(price);

  return (
    <Dialog open={phase !== null} onOpenChange={(next) => !next && onClose()}>
      {/* Geometri eski buy-credits-button.tsx'ten aynen taşındı ve üç ölçülmüş
          tuzağı taşıyor (bkz. docs/payments-creem.md):
          - TEK KAYDIRMA BAĞLAMI: kap `overflow-hidden`, kaydırma yalnızca
            iframe'in içinde. Aksi hâlde iç içe iki kaydırma çubuğu çıkıyor.
          - `dvh`, `vh` değil: mobilde `vh` adres çubuğunu yok sayar.
          - Ödeme fazında yükseklik KESİN: cross-origin iframe'in içerik boyu
            bilinmiyor ve yalnızca `max-h` ile 150px'lik varsayılanda kalıyor.
          ⚠️ Buraya tipografi sınıfı yazma: `cn` projenin `text-body`/
          `text-helper` ölçeğini tanımıyor ve sessizce siliyor. */}
      <DialogContent
        className={`flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-[33rem] flex-col overflow-hidden p-4 sm:w-full sm:p-6 ${
          phase === "paying" ? "h-[min(860px,90dvh)]" : ""
        }`}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="mb-4 flex shrink-0 items-baseline justify-between gap-2 border-b border-stone-200 pb-3">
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

        {phase === "paying" && checkoutUrl && (
          <>
            {/* `min-h-0` taşıyıcı: flex çocuğunun varsayılan `min-height:auto`
                değeri uzun formu kaba ittirir ve dış kaydırma geri gelir. */}
            <div className="min-h-0 flex-1">
              {/* `theme` sabit "light": koyu yüzeyler marka yüzeyi, dark
                  mode değil (CLAUDE.md). */}
              <CreemCheckoutInline
                checkoutUrl={checkoutUrl}
                locale={locale}
                theme="light"
                onComplete={onComplete}
                style={{ width: "100%", height: "100%" }}
              />
            </div>
            {/* Çerçeve yüklenmezse (reklam engelleyici, ağ) çıkmaz olmasın.
                İkinci bir kırmızı düğme değil, metin bağlantısı. */}
            <p className="mt-3 shrink-0 text-helper text-stone-600">
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-ink-950"
              >
                {t("frameFallback")}
              </a>
            </p>
            <p className="mt-1 shrink-0 text-helper text-stone-600">{tc("note")}</p>
          </>
        )}

        {phase === "confirming" && <p className="shrink-0 text-body text-stone-600">{t("confirming")}</p>}
        {phase === "slow" && <p className="shrink-0 text-body text-stone-600">{t("slow")}</p>}
      </DialogContent>
    </Dialog>
  );
}
