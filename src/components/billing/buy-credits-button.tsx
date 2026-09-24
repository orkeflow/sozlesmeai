"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CreemCheckoutInline } from "@creem_io/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRouter } from "@/i18n/navigation";
import { readCreditBalanceAction } from "@/actions/workspace";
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
 * Ödeme bittikten sonra bakiyeyi yoklama penceresi: 2 sn arayla en çok 5 kez,
 * yani ~10 sn. Webhook tipik olarak bir saniyenin altında geliyor (2026-09-23
 * canlı doğrulaması); bu pencere gecikmeli teslimata tolerans, bir garanti
 * değil. Dolmadan artış görülmezse ekran "birazdan yansıyacak" diyor —
 * "yüklendi" DEMİYOR, çünkü bunu bilmiyoruz.
 */
const POLL_INTERVAL_MS = 2000;
const POLL_ATTEMPTS = 5;

/**
 * Ödeme akışının fazları. Tek bir `error` boolean'ı yerine açık bir faz
 * alanı: contract-workspace.tsx'in "her hatayı tek boolean'a indirme" hatası
 * burada tekrarlanmıyor, çünkü fazların her biri kullanıcıya FARKLI bir şey
 * söylüyor.
 */
type Phase = "idle" | "paying" | "confirming" | "settled" | "slow";

/**
 * Kredi satın alma (design.md §3 — `/settings`'in TEK birincil eylemi;
 * sayfadaki diğer düğmeler `secondary`).
 *
 * ÖDEME FORMU BU SAYFADA (2026-09-23). Eskiden buradan `window.location.href`
 * ile Creem'in barındırdığı sayfaya çıkılıyordu; artık aynı checkout adresi
 * `@creem_io/react`'in gömülü çerçevesine veriliyor ve form kendi modalımızın
 * içinde çiziliyor. Kart alanları yine Creem'in origin'inde — merchant of
 * record o, kart verisi bu uygulamaya hiç uğramıyor (`note` metni tam olarak
 * bunu söylüyor ve form artık bizimmiş gibi göründüğü için DAHA gerekli).
 *
 * Değişmeyen kural: krediyi yazan tek yer `checkout.completed` webhook'u.
 * Creem'in `onComplete`i yalnızca ekran içindir — dokümanı da bunu açıkça
 * yazıyor — ve burada tek yaptığı yoklamayı başlatmak.
 */
export function BuyCreditsButton({ initialBalance }: { initialBalance: number }) {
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
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"forbidden" | "unavailable" | "generic" | null>(null);
  /* Varsayılan 5'lik: tam olarak bir sözleşme. Tek fiyatta en küçük paket
     zaten ürünün bir biriminin karşılığı, yani kullanıcıyı hiçbir şeye
     yetmeyen bir bakiyede bırakmıyor. */
  const [pack, setPack] = useState<PackId>("p5");
  const [phase, setPhase] = useState<Phase>("idle");
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);

  const selected = PACKS.find((option) => option.id === pack)!;

  /* Boş bağımlılık listesi ZORUNLU: CreemCheckoutInline'ın effect'i
     `[checkoutUrl, theme, locale]`e bağlı ve `onComplete`i bağımlılığa
     ALMIYOR, yani çerçeve ilk verdiğimiz kapanışı ömrü boyunca tutuyor. Bu
     yüzden burada state OKUNMUYOR; tek iş fazı ilerletmek (setState kararlı). */
  const handleComplete = useCallback(() => {
    setPhase("confirming");
  }, []);

  function start() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/credits/checkout", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ pack }),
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

        setCheckoutUrl(url);
        setPhase("paying");
      } catch {
        setError("generic");
      }
    });
  }

  function closeDialog() {
    setPhase("idle");
    setCheckoutUrl(null);
  }

  /* Ödeme sonrası yoklama. `cancelled` bayrağı, modal kapatıldığında ya da
     bileşen söküldüğünde döngüyü durduruyor — aksi hâlde kapalı bir ekran
     için sunucuya istek atmaya devam ederdi. */
  useEffect(() => {
    if (phase !== "confirming") return;

    let cancelled = false;

    (async () => {
      for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        if (cancelled) return;

        try {
          const { balance } = await readCreditBalanceAction();
          if (cancelled) return;
          if (balance > initialBalance) {
            setPhase("settled");
            /* Arkadaki bakiye kartını sunucudan tazeler. @/i18n/navigation'dan
               — next/navigation olsaydı dil ön eki kaybolurdu. */
            router.refresh();
            return;
          }
        } catch {
          /* Yoklama bir yan yol: okunamaması ödemeyi etkilemiyor. Döngü
             devam eder, süre dolarsa "slow" metni çıkar. */
        }
      }

      if (!cancelled) setPhase("slow");
    })();

    return () => {
      cancelled = true;
    };
  }, [phase, initialBalance, router]);

  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="text-helper text-stone-600">{t("choosePack")}</legend>
        {/* Seçim kartları `secondary` görünümde: sayfadaki tek birincil eylem
            aşağıdaki satın alma düğmesi (design.md §3/§5). */}
        <div className="grid gap-2 sm:grid-cols-2">
          {PACKS.map((option) => {
            const isSelected = pack === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setPack(option.id)}
                aria-pressed={isSelected}
                disabled={pending}
                className={`flex flex-col items-start rounded-[var(--radius)] border px-3 py-2 text-left transition-colors ${
                  isSelected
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

      <Dialog open={phase !== "idle"} onOpenChange={(next) => !next && closeDialog()}>
        {/* Dialog primitifi DEĞİŞTİRİLMİYOR; varsayılan `max-w-md` (448px)
            460px'lik ödeme çerçevesine dar geldiği ve çerçeve küçük ekranda
            taştığı için geometri yalnızca bu çağrıda ayarlanıyor.

            TEK KAYDIRMA BAĞLAMI KURALI. Burası bir süre `max-h-[90vh]
            overflow-y-auto` + çerçeveye sabit `height: 860` taşıdı ve sonuç
            İÇ İÇE İKİ KAYDIRMA ÇUBUĞUydu: viewport ~955px'in altına düştüğü
            anda hem diyalog hem Creem'in kendi sayfası kayıyordu. Kap artık
            `overflow-hidden` ve kaydırma yalnızca iframe'in içinde kalıyor.

            `dvh`, `vh` DEĞİL: mobil tarayıcıda `vh` adres çubuğu gizliymiş
            gibi ölçer, yani modal gerçek görünür alandan uzun olur ve alt
            kenarı çubuğun altında kalır.

            `w-[calc(100vw-2rem)] sm:w-full`: primitif `fixed` bir elemana
            `w-full` veriyor ve orada `w-full` = 100vw, yani dar telefonda
            kutu iki kenara YAPIŞIYORDU. `sm` üstünde `max-w` zaten sınırlıyor.

            ⚠️ Buraya tipografi sınıfı yazma: bu dize `cn`den geçiyor ve `cn`
            projenin `text-body`/`text-helper` ölçeğini tanımıyor, sessizce
            siliyor (gerekçe: src/lib/utils.ts başlığı).

            ÖDEME FAZINDA YÜKSEKLİK KESİN, YALNIZCA ÜST SINIR DEĞİL. `max-h`
            tek başına bırakıldığında kabın yüksekliğini İÇERİK belirliyor;
            iframe cross-origin olduğu için içeriğinin boyu bilinmiyor ve
            yerine getirilen eleman olarak VARSAYILAN 150px'te kalıyor. O
            hâlde `flex-1`in dağıtacağı artık alan hiç oluşmuyor ve ödeme
            formu 150px'lik bir yarığa sıkışıyor — ölçülerek görüldü. 860px
            Creem'in kendi overlay'inin seçtiği değer (`min(860px,100%)`);
            burada viewport'a `90dvh` ile bağlanıyor. Diğer fazlarda çerçeve
            sökülü olduğu için kesin yükseklik verilmiyor, yoksa iki satırlık
            metnin altında kocaman boş bir kutu kalırdı. */}
        <DialogContent
          className={`flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-[33rem] flex-col overflow-hidden p-4 sm:w-full sm:p-6 ${
            phase === "paying" ? "h-[min(860px,90dvh)]" : ""
          }`}
        >
          <DialogHeader className="shrink-0">
            <DialogTitle>{t("dialogTitle")}</DialogTitle>
            <DialogDescription>{t("dialogDescription")}</DialogDescription>
          </DialogHeader>

          {/* Seçilen paketin özeti — yeni anahtar değil, kartlardaki aynı
              üç metin. Kullanıcı ne için ödediğini çerçeveye bakmadan görsün. */}
          <div className="mb-4 flex shrink-0 items-baseline justify-between gap-2 border-b border-stone-200 pb-3">
            <span className="text-body font-medium text-ink-950">{t(selected.contracts)}</span>
            <span className="text-right">
              <span className="block text-body text-ink-950">{t(selected.price)}</span>
              <span className="block text-helper text-stone-600">{t(selected.credits)}</span>
            </span>
          </div>

          {phase === "paying" && checkoutUrl && (
            <>
              {/* `min-h-0` TAŞIYICI, süs değil: bir flex çocuğunun
                  varsayılan `min-height` değeri `auto`dur, yani içeriğinden
                  küçülmeyi reddeder. O hâlde uzun ödeme formu kabı iterdi,
                  `max-h-[90dvh]` aşılırdı ve dış kaydırma geri gelirdi.

                  Bu, Creem'in KENDİ overlay'inin kurgusunun aynısı —
                  @creem_io/embed paketi orada `flex:1 1 auto; min-height:0`
                  ve `height:min(860px,100%)` kullanıyor. Sabit 860px o
                  modelden sapmaydı. */}
              <div className="min-h-0 flex-1">
                {/* `theme` sabit "light": uygulamanın koyu yüzeyleri marka
                    yüzeyi, dark mode değil (CLAUDE.md). Çerçevenin ziyaretçinin
                    işletim sistemi temasına düşmesi ekranla çelişirdi.

                    `height: "100%"` güvenli: SDK `style`ı en dış `div`e
                    koyuyor ve iframe'i `height:100%` ile DOĞRUDAN o div'e
                    ekliyor (embed/dist/index.js — `container.appendChild`),
                    yani araya yüzdeyi kıracak bir katman girmiyor. */}
                <CreemCheckoutInline
                  checkoutUrl={checkoutUrl}
                  locale={locale}
                  theme="light"
                  onComplete={handleComplete}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              {/* Çerçeve yüklenmezse (reklam engelleyici, ağ) kullanıcı
                  çıkmazda kalmasın. İkinci bir kırmızı düğme değil, metin
                  bağlantısı — design.md §3. */}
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
            </>
          )}

          {/* Ödeme sonrası fazlar: çerçeve sökülmüş oluyor, yani `flex-1`
              taşıyan çocuk yok ve diyalog `max-h` altında içeriğine göre
              kısalıyor — sabit yükseklik olsaydı burada boş bir kutu kalırdı. */}
          {phase === "confirming" && (
            <p className="shrink-0 text-body text-stone-600">{t("confirming")}</p>
          )}
          {phase === "settled" && <p className="shrink-0 text-body text-ink-950">{t("settled")}</p>}
          {phase === "slow" && <p className="shrink-0 text-body text-stone-600">{t("slow")}</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
