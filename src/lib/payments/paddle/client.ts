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
      settings?: { displayMode?: "overlay"; locale?: string };
    }) => void;
    close: () => void;
  };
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
  // Build anında gömülür (NEXT_PUBLIC_); tanımsızsa ödeme açılmaz.
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!token) throw new Error("paddle_client_token");
  const paddle = await loadScript();
  if (!initialized) {
    // PADDLE_ENV: sandbox → Environment.set("sandbox"); production → çağrı yok.
    if (input.environment === "sandbox") paddle.Environment.set("sandbox");
    paddle.Initialize({
      token,
      eventCallback: (event) => currentHandler?.(event),
    });
    initialized = true;
  }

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
      settings: { displayMode: "overlay", locale: input.locale },
    });
  });
}
