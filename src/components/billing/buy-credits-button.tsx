"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { approxTryFromUsdLabel } from "@/lib/payments/try-display";

/**
 * Paket seçenekleri — mesaj anahtarları TAM YOL olarak yazılıyor.
 *
 * Kısa segment + şablon literali (`packs.items.${id}.price`) kullanmak, tip
 * düzeyinde çapraz çarpıma dönüşüp var olmayan anahtarlar uyduruyor; aynı tuzak
 * landing/pricing-section.tsx'te de yazılı. `id` alanı sunucuya gönderilen
 * değer (CREDIT_PACKS anahtarı), metin alanları yalnızca gösterim.
 *
 * FİYAT DİZELERİ mesaj dosyasında ve Creem panelindeki ürün fiyatlarıyla ELLE
 * senkron — kod para birimi ya da tutar hesaplamıyor (bkz. creem/config.ts).
 *
 * KARTIN BAŞLIĞI SÖZLEŞME, yardımcı satırı kredi (2026-09-18) — landing'deki
 * paket listesiyle aynı şekil ve aynı gerekçe (pricing-section.tsx). Eski
 * `hint` anahtarı bu yüzden `contracts` oldu: taşıdığı metin artık bir ipucu
 * değil, satırın kendisi. İndirim ise kredi satırında kalıyor — iskonto kredi
 * başına geliyor, sözleşme başına değil.
 */
const PACKS = [
  { id: "p5", contracts: "packs.p5.contracts", credits: "packs.p5.credits", price: "packs.p5.price" },
  { id: "p15", contracts: "packs.p15.contracts", credits: "packs.p15.credits", price: "packs.p15.price" },
  { id: "p50", contracts: "packs.p50.contracts", credits: "packs.p50.credits", price: "packs.p50.price" },
  { id: "p150", contracts: "packs.p150.contracts", credits: "packs.p150.credits", price: "packs.p150.price" },
] as const;

type PackId = (typeof PACKS)[number]["id"];

/**
 * Kredi satın alma düğmesi (design.md §3 — `/settings`'in TEK birincil eylemi;
 * sayfadaki diğer iki düğme `secondary`).
 *
 * Akış kasıtlı olarak tek yönlü: burada yalnızca Creem'in barındırdığı ödeme
 * sayfasının adresi alınır ve oraya gidilir. Bakiye bu istekle DEĞİŞMEZ —
 * krediyi yazan tek yer `checkout.completed` webhook'u. Bu yüzden düğme
 * "kredi yüklendi" gibi bir başarı durumu göstermez; gösterseydi, ödeme
 * sayfasında vazgeçen kullanıcıya yalan söylemiş olurdu.
 */
export function BuyCreditsButton() {
  const t = useTranslations("dashboard.credits.topUp");
  /* Kök ad alanı — aynı cümle landing'in fiyat bölümünde de geçiyor. */
  const tc = useTranslations("currency");

  /* Bkz. lib/payments/try-display.ts: TL, gösterilen dolar dizesinden
     türetiliyor; yeni bir fiyat senkron noktası açılmıyor. */
  const approxTry = (priceLabel: string) => {
    const amount = approxTryFromUsdLabel(priceLabel);
    return amount === null ? null : tc("approxTry", { amount });
  };
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"forbidden" | "unavailable" | "generic" | null>(null);
  /* Varsayılan 5'lik: tam olarak bir sözleşme. Tek fiyatta en küçük paket
     zaten ürünün bir biriminin karşılığı, yani kullanıcıyı hiçbir şeye
     yetmeyen bir bakiyede bırakmıyor. */
  const [pack, setPack] = useState<PackId>("p5");

  function start() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/credits/checkout", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ locale, pack }),
        });

        if (!response.ok) {
          /* contract-workspace.tsx'teki "her hatayı tek boolean'a indirme"
             hatası burada tekrarlanmıyor: üç durumun üçü de kullanıcının
             yapabileceği farklı bir şeye karşılık geliyor — yetkisi yok,
             ödeme kapalı, ya da tekrar dene. */
          setError(
            response.status === 403 ? "forbidden" : response.status === 503 ? "unavailable" : "generic",
          );
          return;
        }

        const { url } = (await response.json()) as { url?: string };
        if (!url) {
          setError("generic");
          return;
        }

        window.location.href = url;
      } catch {
        setError("generic");
      }
    });
  }

  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="text-helper text-stone-600">{t("choosePack")}</legend>
        {/* Seçim kartları `secondary` görünümde: sayfadaki tek birincil eylem
            aşağıdaki satın alma düğmesi (design.md §3/§5). */}
        <div className="grid gap-2 sm:grid-cols-2">
          {PACKS.map((option) => {
            const selected = pack === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setPack(option.id)}
                aria-pressed={selected}
                disabled={pending}
                className={`flex flex-col items-start rounded-[var(--radius)] border px-3 py-2 text-left transition-colors ${
                  selected
                    ? "border-ink-950 bg-paper-50"
                    : "border-stone-200 bg-paper-50 hover:bg-paper-100"
                }`}
              >
                <span className="flex w-full items-baseline justify-between gap-2">
                  <span className="text-body font-medium text-ink-950">{t(option.contracts)}</span>
                  <span className="text-body text-ink-950">{t(option.price)}</span>
                </span>
                <span className="flex w-full items-baseline justify-between gap-2">
                  <span className="text-helper text-stone-600">{t(option.credits)}</span>
                  {approxTry(t(option.price)) && (
                    <span className="text-helper text-stone-600">
                      {approxTry(t(option.price))}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <Button type="button" onClick={start} disabled={pending}>
        {pending ? t("pending") : t("cta")}
      </Button>
      <p className="text-helper text-stone-600">{t("note")}</p>
      {/* Tahsilatın dolar olduğunu söyleyen cümle; yukarıdaki TL rakamları
          yaklaşık ve bunu yazmayan bir ekran kullanıcıya yalan söylerdi. */}
      <p className="text-helper text-stone-600">{tc("note")}</p>
      {error && <p className="text-helper text-state-error">{t(`errors.${error}`)}</p>}
    </div>
  );
}
