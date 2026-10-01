import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";
import { PricePreviewBadge } from "@/components/landing/price-preview-badge";
import { SectionHeading } from "@/components/landing/section-heading";
import { approxTryFromUsdLabel } from "@/lib/payments/try-display";

/**
 * design.md §6.8 — TEK KART (2026-09-20).
 *
 * Tarihçe üç dönüş yaptı ve hepsi burada yazılı olmalı: üç paket kartı →
 * "kullandıkça öde" tek kartı (20260910120000) → AI/şablon ikili kartı
 * (2026-09-15) → yeniden tek kart. Bu sonuncusu ilkine dönüş DEĞİL: kademe
 * satın alınmıyor, her sözleşme aynı ücreti ödüyor ve karşılaştırılacak bir
 * şey yok — "iki kartın karşılaştırması bölümün mesajıdır" gerekçesi, iki
 * fiyat ortadan kalkınca kendiliğinden düştü.
 *
 * KIRMIZI DİSİPLİNİ (design.md §3/§5): kartta düğme yok. Bölümün tek kırmızı
 * CTA'sı kartın ALTINDA.
 *
 * PAKETLER KALDIRILDI (2026-09-26, PDF'te ödeme): önceden yükleme yok, satılan
 * tek şey bir sözleşmenin ilk PDF'i. Kartın hemen altındaki not ödemenin
 * Paddle'dan alındığını ve iade kuralını söylüyor, İade Politikası'na bağlanıyor
 * (2026-09-30, Paddle incelemesi).
 *
 * `FEATURE_KEYS` kısa ("f1") değil TAM yol tutar: `.map` içinde şablon
 * literaliyle kurulan yollar tip düzeyinde çapraz çarpıma dönüşüp var olmayan
 * anahtarlar üretiyordu.
 */
const FEATURE_KEYS = [
  "tier.features.f1",
  "tier.features.f2",
  "tier.features.f3",
  "tier.features.f4",
  "tier.features.f5",
  "tier.features.f6",
] as const;

export function PricingSection() {
  const t = useTranslations("pricing");
  /* Kök ad alanı, `pricing` içi değil: aynı cümle sözleşme ekranındaki PDF
     ödeme penceresinde de geçiyor ve iki kopyadan biri güncellenmeyi
     unutulurdu. */
  const tc = useTranslations("currency");

  /* TL rakamı hiçbir yere YAZILMIYOR, ekranda gösterilen dolar dizesinden
     türetiliyor — fiyatın tek yeri mesaj dosyası, ikinci bir kopya
     açılmıyor (bkz. lib/payments/try-display.ts).
     Dize beklenen şekle uymazsa null döner ve satır HİÇ basılmaz. */
  const approxTry = (priceLabel: string) => {
    const amount = approxTryFromUsdLabel(priceLabel);
    return amount === null ? null : tc("approxTry", { amount });
  };

  return (
    <section id="pricing" className="bg-paper-50 py-20 sm:py-28">
      <Container>
        {/*
          Başlık ortalı: kartlar `mx-auto max-w-3xl` ile ortada duruyor
          (design.md §6.8 "ortalı, ~48rem"), sola dayalı bir başlık onlarla
          hizasızdı — 1440px'te başlık x=112, kartlar x=337'den başlıyordu.
        */}
        <SectionHeading
          title={t("title")}
          description={t("description")}
          align="center"
        />

        {/* Tek kart, ortalı. Paket bloğu `max-w-3xl`; bu kart onun yarısı
            kadar ve ikisi de `mx-auto`, yani ortak bir eksende duruyorlar —
            eski iki kartlı ızgarada sol kenarların hizalanması gerekiyordu,
            burada hizanın ölçüsü merkez. */}
        <div className="mx-auto mt-14 max-w-sm">
          <div className="flex flex-col rounded-2xl border border-ink-950 bg-paper-50 p-7">
            <h3 className="text-card-title text-ink-950">{t("tier.name")}</h3>

            <p
              className="mt-5 font-heading text-[2rem] font-bold leading-none tracking-tight text-ink-950"
              data-numeric
            >
              <PricePreviewBadge />
              <span className="ml-1.5 text-helper font-normal text-stone-600">
                {t("perContract")}
              </span>
            </p>
            {approxTry(t("tier.price")) && (
              <p className="mt-1.5 text-helper text-stone-600" data-numeric>
                {approxTry(t("tier.price"))}
              </p>
            )}

            <p className="mt-3 text-helper leading-relaxed text-stone-600">{t("tier.tagline")}</p>

            <ul className="mt-7 grow space-y-3">
              {FEATURE_KEYS.map((featureKey) => (
                <li key={featureKey} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
                  <span className="text-helper leading-relaxed text-stone-800">{t(featureKey)}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-center text-helper leading-relaxed text-stone-600">
            {t.rich("paddleNote", {
              link: (chunks) => (
                <Link href="/refunds" className="font-medium text-ink-950 underline underline-offset-2 hover:text-brand-red-700">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>

        {/* Bölümün TEK kırmızı eylemi. */}
        <div className="mt-8 flex flex-col items-center">
          <Button asChild>
            <Link href="/signup">{t("cta")}</Link>
          </Button>
          <p className="mt-3 text-center text-helper leading-relaxed text-stone-600">
            {t("ctaNote")}
          </p>
        </div>

        <div className="mx-auto mt-6 max-w-3xl">
          {/* Tahsilatın dolar olduğunu SÖYLEYEN cümle. Yukarıdaki TL rakamları
              yaklaşık ve bunu açıkça yazmayan bir ekran, kartına farklı bir
              tutar düşen kullanıcıya yalan söylemiş olurdu. */}
          <p className="text-center text-helper leading-relaxed text-stone-600">{tc("note")}</p>
        </div>
      </Container>
    </section>
  );
}
