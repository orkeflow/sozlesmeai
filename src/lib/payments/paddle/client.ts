"use client";

/**
 * Paddle.js v2 yükleyicisi — npm paketi yok, betik Paddle'ın kendi CDN'inden.
 * Paddle, checkout betiğinin kendi alan adından yüklenmesini şart koşuyor (PCI
 * kapsamı onda kalıyor); bir paket de sonuçta aynı adresi yüklerdi.
 *
 * `Initialize` sayfa başına YALNIZCA BİR KEZ çağrılabiliyor ve olay geri
 * çağrısı orada veriliyor. Her ödeme denemesinin kendi dinleyicisi olsun diye
 * geri çağrı modül düzeyindeki `currentHandler`a yönlenir.
 */

const SCRIPT_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

type PaddleEvent = { name?: string; data?: unknown };

type PaddleGlobal = {
  Environment: { set: (env: "sandbox" | "production") => void };
  Initialize: (options: { token: string; eventCallback: (event: PaddleEvent) => void }) => void;
  Checkout: {
    open: (options: {
      transactionId: string;
      customer?: { email: string };
      settings?: { displayMode?: "overlay"; locale?: string; variant?: "one-page" | "multi-page" | "express" };
    }) => void;
    close: () => void;
  };
  /** Paddle.js'in kendi yanıtı camelCase — REST `/pricing-preview`in snake_case'inden FARKLI. */
  PricePreview: (request: {
    items: { priceId: string; quantity: number }[];
    address?: { countryCode: string };
  }) => Promise<{ data: { details: { lineItems: { formattedTotals: { total: string } }[] } } }>;
};

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

let scriptPromise: Promise<PaddleGlobal> | null = null;
let initialized = false;
let currentHandler: ((event: PaddleEvent) => void) | null = null;

function loadScript(): Promise<PaddleGlobal> {
  if (window.Paddle) return Promise.resolve(window.Paddle);
  scriptPromise ??= new Promise<PaddleGlobal>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.Paddle ? resolve(window.Paddle) : reject(new Error("paddle_missing")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("paddle_script"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export type CheckoutOutcome = "completed" | "closed";

/**
 * Betiği yükler ve `Initialize`i (sayfa başına YALNIZCA BİR KEZ) çağırır.
 * Hem `openPaddleCheckout` hem `previewPdfPrice` bunu paylaşır — bir ziyaretçi
 * önce fiyatı görüp sonra ödemeye geçerse betik ikinci kez yüklenmez/initialize
 * edilmez.
 */
async function ensurePaddleReady(environment: "sandbox" | "production"): Promise<PaddleGlobal> {
  // Build anında gömülür (NEXT_PUBLIC_); tanımsızsa ödeme/fiyat açılmaz.
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!token) throw new Error("paddle_client_token");
  const paddle = await loadScript();
  if (!initialized) {
    // Ortam sunucudan gelir (checkout yanıtı ya da sayfa prop'u); sabit değer yok.
    paddle.Environment.set(environment);
    paddle.Initialize({
      token,
      eventCallback: (event) => currentHandler?.(event),
    });
    initialized = true;
  }
  return paddle;
}

/**
 * Sunucunun oluşturduğu işlemi overlay'de açar. Kullanıcı ödemeyi bitirirse
 * `completed`, pencereyi kapatırsa `closed` ile çözülür. Betik yüklenemezse
 * ya da client-side token build'e girmemişse fırlatır — çağıran "ödeme şu an
 * kullanılamıyor" der.
 *
 * `completed` YALNIZCA PDF'i yeniden istemenin işaretidir: PDF hakkını açan
 * şey Paddle'ın imzalı webhook'u; o gelmeden PDF rotası 402 dönmeye devam eder.
 */
export async function openPaddleCheckout(input: {
  transactionId: string;
  environment: "sandbox" | "production";
  locale: string;
  customerEmail: string | null;
}): Promise<CheckoutOutcome> {
  const paddle = await ensurePaddleReady(input.environment);

  return new Promise<CheckoutOutcome>((resolve) => {
    let completed = false;
    currentHandler = (event) => {
      if (event.name === "checkout.completed") {
        completed = true;
        /* Başarı ekranını beklemeden kapat: PDF bizim ekranımızda iniyor, ve
           overlay'in kendi "tamam" adımı ikinci bir tık istemekten başka iş
           yapmıyor. */
        paddle.Checkout.close();
        resolve("completed");
      } else if (event.name === "checkout.closed" && !completed) {
        currentHandler = null;
        resolve("closed");
      }
    };
    paddle.Checkout.open({
      transactionId: input.transactionId,
      ...(input.customerEmail ? { customer: { email: input.customerEmail } } : {}),
      settings: { displayMode: "overlay", locale: input.locale, variant: "one-page" },
    });
  });
}

/**
 * Ödeme adımındaki fiyat etiketi — gerçek `Paddle.PricePreview()` çağrısı,
 * tarayıcıda. Checkout zaten bu betiği yükleyecek; burada ayrı bir şey
 * yüklenmiyor. Kimlik VE ortam sunucuda okunup PROP olarak buraya gelir (bkz.
 * contract sayfası → `pdfPricingContext()`) — public bir env değişkeni YOK.
 *
 * Hiçbir zaman fırlatmaz: yapılandırma eksik, betik yüklenemedi, ya da Paddle
 * hata döndü — hepsi `null`, çağıran "—" gösterip düğmeyi kapalı tutar.
 */
export async function previewPdfPrice(input: {
  priceId: string;
  environment: "sandbox" | "production";
  countryCode?: string;
}): Promise<string | null> {
  try {
    const paddle = await ensurePaddleReady(input.environment);
    const result = await paddle.PricePreview({
      items: [{ priceId: input.priceId, quantity: 1 }],
      ...(input.countryCode ? { address: { countryCode: input.countryCode } } : {}),
    });
    const total = result.data?.details?.lineItems?.[0]?.formattedTotals?.total;
    return typeof total === "string" && total.length > 0 ? total : null;
  } catch {
    return null;
  }
}
