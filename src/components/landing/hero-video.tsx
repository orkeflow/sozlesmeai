"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

export function HeroVideo() {
  const t = useTranslations("hero.video");
  const videoRef = useRef<HTMLVideoElement>(null);
  const autoplayAllowed = useRef(true);
  const inView = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    autoplayAllowed.current = !preference.matches;

    const syncPlayback = () => {
      if (inView.current && !document.hidden && autoplayAllowed.current) {
        void video.play().then(() => {
          if (disposed || !inView.current || document.hidden || !autoplayAllowed.current) video.pause();
        }).catch((error: unknown) => {
          // Yalnızca tarayıcının otomatik oynatma reddi kalıcıdır. Yükleme sürerken
          // ekrandan çıkılınca pause() bekleyen play()'i AbortError ile keser;
          // onu ret saymak videoyu o sayfada bir daha başlatmıyordu.
          if (error instanceof DOMException && error.name === "NotAllowedError") {
            autoplayAllowed.current = false;
          }
        });
      } else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.1 });
    const onPreference = () => {
      autoplayAllowed.current = !preference.matches;
      syncPlayback();
    };
    observer.observe(video);
    preference.addEventListener("change", onPreference);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", onPreference);
      document.removeEventListener("visibilitychange", syncPlayback);
      disposed = true;
      video.pause();
    };
  }, []);

  return (
    <div data-enter-panel className="overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 shadow-card">
      <div className="relative aspect-video">
        <video
          ref={videoRef}
          src="/videos/sozlesmeai-hero.mp4"
          className="h-full w-full object-contain"
          width={1920}
          height={1080}
          muted
          loop
          playsInline
          preload="none"
          poster="/videos/sozlesmeai-hero-poster.webp"
          aria-label={t("label")}
          onError={() => { autoplayAllowed.current = false; setFailed(true); }}
        >
          {t("fallback")}
        </video>
        {failed ? (
          // A video error can clear the native poster; keep a visible fallback.
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/videos/sozlesmeai-hero-poster.webp" alt="" className="absolute inset-0 h-full w-full object-contain" />
        ) : null}
      </div>
      {failed ? <p role="status" className="px-4 py-3 text-helper text-paper-50">{t("unavailable")}</p> : null}
    </div>
  );
}
