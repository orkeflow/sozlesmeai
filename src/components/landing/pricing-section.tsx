import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";
import { SectionHeading } from "@/components/landing/section-heading";
import { approxTryFromUsdLabel } from "@/lib/payments/try-display";

/**
 * design.md §6.9 — TEK KART (2026-09-20).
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
 * Paketler kart DEĞİL, düz liste: kart içinde kart, §6.9'un açıkça
 * yasakladığı şey.
 *
 * PAKET SATIRI ÖNCE SÖZLEŞME YAZAR, sonra krediyi (2026-09-18). Satın alınan
 * şey sözleşme; kredi onu ölçen soyut birim ve "15 kredi" tek başına alıcının
 * sorusunu ("bu para bana kaç sözleşme veriyor?") cevaplamıyordu. 2026-09-20'ye
 * kadar satır İKİ karşılık birden yazıyordu ("1 AI sözleşmesi ya da 3 şablon"),
 * çünkü kredi iki katman arasında serbest harcanırken tek sayı yalan olurdu.
 * Tek fiyatta tek sayı DOĞRU — ve her paket tam sayıda sözleşme (5'in katı).
 * Kredi satırı yine de duruyor: bakiye kredi cinsinden gösteriliyor.
 *
 * İNDİRİM KREDİ SATIRINDA, sözleşme başlığında değil: iskonto kredi başına
 * geliyor, sözleşme başına değil.
 *
 * `FEATURE_KEYS` kısa ("f1") değil TAM yol tutar: `.map` içinde şablon
 * literaliyle kurulan yollar tip düzeyinde çapraz çarpıma dönüşüp var olmayan
 * anahtarlar üretiyordu. Aynı tuzak paket satırlarında da geçerli, o yüzden
 * `PACK_KEYS` de tam yol taşıyor.
 */
const FEATURE_KEYS = [
  "tier.features.f1",
  "tier.features.f2",
  "tier.features.f3",
  "tier.features.f4",
  "tier.features.f5",
  "tier.features.f6",
] as const;

const PACK_KEYS = [
  { contracts: "packs.p5.contracts", credits: "packs.p5.credits", price: "packs.p5.price" },
  { contracts: "packs.p15.contracts", credits: "packs.p15.credits", price: "packs.p15.price" },
  { contracts: "packs.p50.contracts", credits: "packs.p50.credits", price: "packs.p50.price" },
  { contracts: "packs.p150.contracts", credits: "packs.p150.credits", price: "packs.p150.price" },
] as const;

export function PricingSection() {
  const t = useTranslations("pricing");
  /* Kök ad alanı, `pricing` içi değil: aynı cümle /settings'teki kredi
     yükleme kutusunda da geçiyor ve iki kopyadan biri güncellenmeyi
     unutulurdu. */
  const tc = useTranslations("currency");

  /* TL rakamı hiçbir yere YAZILMIYOR, ekranda gösterilen dolar dizesinden
     türetiliyor — fiyat zaten Creem ürünü ve mesaj dosyası olmak üzere iki
     yerde elle senkron, üçüncüsü açılmıyor (bkz. lib/payments/try-display.ts).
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
          (design.md §6.9 "ortalı, ~48rem"), sola dayalı bir başlık onlarla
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
              {t("tier.price")}
              <span className="ml-1.5 text-helper font-normal text-stone-600">
                {t("perContract")}
              </span>
            </p>
            <p className="mt-1.5 text-helper text-stone-600" data-numeric>
              {t("tier.credits")}
            </p>
            {approxTry(t("tier.price")) && (
              <p className="mt-0.5 text-helper text-stone-600" data-numeric>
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

        {/* Kartla aynı eksende (ikisi de `mx-auto`), ama daha geniş: paket
            listesi iki sütunlu bir satır ve kart genişliğine sıkıştırıldığında
            fiyat sütunu başlığın altına kaçıyor. */}
        <div className="mx-auto mt-12 max-w-3xl">
          <h3 className="text-card-title text-ink-950">{t("packs.title")}</h3>
          <p className="mt-1.5 text-helper leading-relaxed text-stone-600">
            {t("packs.description")}
          </p>

          <dl className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
            {PACK_KEYS.map((pack) => (
              <div key={pack.credits} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-helper text-stone-800" data-numeric>
                  {t(pack.contracts)}
                  <span className="block text-stone-600">{t(pack.credits)}</span>
                </dt>
                <dd className="text-right text-helper font-medium text-ink-950" data-numeric>
                  {t(pack.price)}
                  {approxTry(t(pack.price)) && (
                    <span className="block font-normal text-stone-600">
                      {approxTry(t(pack.price))}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-helper leading-relaxed text-stone-600">{t("packs.footnote")}</p>
          {/* Tahsilatın dolar olduğunu SÖYLEYEN cümle. Yukarıdaki TL rakamları
              yaklaşık ve bunu açıkça yazmayan bir ekran, kartına farklı bir
              tutar düşen kullanıcıya yalan söylemiş olurdu. */}
          <p className="mt-1.5 text-helper leading-relaxed text-stone-600">{tc("note")}</p>
        </div>
      </Container>
    </section>
  );
}
