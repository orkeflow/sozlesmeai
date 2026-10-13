import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Belge oluşturma ekranlarındaki güven notu (Txt.md Faz 1F, 2026-10-13).
 *
 * Yalnızca DOĞRULANABİLEN iddialar: her birinin kaynağı, otomatik testi ve elle
 * kontrol adımı `docs/trust-claims.md`'de. Metinler `/lawyer` okumasından
 * (`Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md` (e));
 * değiştirmek o dokümanı da değiştirmek demek. "Sıfır log", "model eğitiminde
 * kullanılmaz" gibi sağlayıcıya dair iddialar bilerek YOK.
 *
 * Kırmızı yok, gölge yok (design.md §3): bu bir bilgi, eylem değil. Bağlantı
 * Gizlilik Politikası'nın "Yapay zekâ sağlayıcılarına aktarım" maddesine gider.
 *
 * `compact`: yalnızca başlık + bağlantı. Koyu görüşme panelinde gövde metni,
 * zaten orada duran sorumluluk notuyla yarışırdı.
 *
 * A4 belgeye (önizleme/PDF) hiçbir zaman girmez — belge modeli ayrı.
 */
type Claim = "ai" | "templates";

function DataTrustNote({
  claim,
  tone = "light",
  compact = false,
  className,
}: {
  claim: Claim;
  tone?: "light" | "dark";
  compact?: boolean;
  className?: string;
}) {
  const t = useTranslations("dataTrust");
  const dark = tone === "dark";

  return (
    <div
      className={cn(
        "flex items-start gap-2.5 text-helper leading-relaxed",
        !compact && "rounded-[var(--radius)] border p-3",
        !compact && (dark ? "border-ink-800" : "border-stone-200 bg-paper-100"),
        className,
      )}
    >
      <ShieldCheck
        className={cn("mt-0.5 size-4 shrink-0", dark ? "text-stone-400" : "text-stone-600")}
        aria-hidden="true"
      />
      <p className={dark ? "text-stone-400" : "text-stone-600"}>
        <span className={cn("font-medium", dark ? "text-paper-50" : "text-ink-950")}>
          {t(`${claim}.title`)}
        </span>
        {!compact && <> — {t(`${claim}.body`)}</>}{" "}
        <Link
          href={{ pathname: "/privacy", hash: "ai-providers" }}
          className={cn(
            "underline underline-offset-4",
            dark ? "text-paper-50 hover:text-stone-200" : "text-ink-900 hover:text-ink-950",
          )}
        >
          {t("link")}
        </Link>
      </p>
    </div>
  );
}

export { DataTrustNote };
