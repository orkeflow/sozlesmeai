/**
 * Markanın sosyal medya profilleri — TEK kaynak.
 *
 * Footer'daki ikon bağlantıları ve `Organization` JSON-LD'sinin `sameAs`ı
 * buradan okur; böylece yapısal veri ekranda görünmeyen bir hesap iddia
 * edemez. Yeni hesap = buraya bir satır + footer'da bir ikon + `footer.social.*`
 * altında bir aria-label. Açılmamış bir hesap buraya yazılmaz (CLAUDE.md:
 * arkasında sayfa olmayan bağlantı eklenmez).
 */
export const SOCIAL_PROFILES = [
  { key: "instagram", href: "https://www.instagram.com/sozlesmeai/" },
] as const;

export type SocialProfileKey = (typeof SOCIAL_PROFILES)[number]["key"];
