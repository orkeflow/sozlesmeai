import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "@/i18n/navigation";

/**
 * Auth ekranları design.md'de hiç tanımlı değil (bkz. Faz 2 planı §9 madde 1).
 * §10 (butonlar), §5 (tek birincil aksiyon) ve §3 (60/25/10/5 renk oranı) ile
 * landing'in mevcut dilinden çıkarıldı: solda ink-950 marka paneli, sağda
 * paper-50 form kartı. Mobilde koyu panel ince bir başlık şeridine iner.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const tNav = useTranslations("nav");
  const tBrand = useTranslations("auth.brandPanel");

  const bullets = ["b1", "b2", "b3", "b4"] as const;

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <div className="bg-ink-950 px-6 py-8 lg:flex lg:w-2/5 lg:flex-col lg:justify-center lg:px-12 lg:py-10">
        {/*
         * Navbar'ın vektör `BrandLockup`'ı yerine kaynak kilidin kendisi:
         * `brand/sozlesmeai-logo.png` içerik kutusuna kırpılıp siyah zemini
         * alfaya çevrilerek `public/brand/`e türetildi (tarif CLAUDE.md'de).
         * `w-fit` şart — `lg:flex-col` kapsayıcıda `<a>` aksi halde panelin
         * tamamına gerilir ve tıklama alanı logodan bağımsız büyür.
         */}
        <Link href="/" className="inline-block w-fit">
          <Image
            src="/brand/sozlesmeai-logo.png"
            alt={tNav("brand")}
            width={1403}
            height={287}
            priority
            // Kutu sabit genişlikte; `sizes` olmadan optimizer 3840px'lik
            // varyantı indiriyor (srcSet 1x/2x deviceSizes'tan türüyor).
            sizes="(min-width: 1024px) 300px, 220px"
            className="h-auto w-[220px] lg:w-[300px]"
          />
        </Link>
        <h1 className="mt-6 hidden font-heading text-section text-paper-50 lg:block">
          {tBrand("title")}
        </h1>
        <p className="mt-3 hidden max-w-sm text-body text-stone-400 lg:block">
          {tBrand("body")}
        </p>
        <ul className="mt-8 hidden space-y-3 lg:block">
          {bullets.map((key) => (
            <li key={key} className="flex items-start gap-2 text-helper text-stone-400">
              {/*
                design.md §3: kırmızı eylem ve önem göstergesidir, süs
                değil. Bu işaretler kırmızıyken signup ekranında kırmızı
                bağlantılar, zorunlu alan yıldızları ve birincil butonla
                birlikte %5 oranını kırıyordu. `state-success` onay anlamını
                da doğru taşıyor (pricing kartları aynı token'ı kullanıyor).
              */}
              <Check
                className="mt-0.5 size-4 shrink-0 text-state-success"
                aria-hidden="true"
              />
              {tBrand(`bullets.${key}`)}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-1 items-center justify-center bg-paper-50 px-6 py-10 lg:px-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
