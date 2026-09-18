import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

/**
 * Landing dışındaki bağımsız sayfalar (Hakkımızda, İletişim, Kullanım
 * Koşulları, Gizlilik) landing ile aynı açık yüzeyi ve aynı navbar/footer
 * kompozisyonunu paylaşır.
 * `(auth)/layout.tsx` gibi burada `params` / `setRequestLocale` yok — locale
 * `[locale]/layout.tsx`te ayarlandı, her sayfa kendi `setRequestLocale`
 * çağrısını tekrarlar.
 *
 * Grup adı 2026-09-19'da `(legal)`ten `(site)`a çevrildi: iletişim sayfası
 * yasal bir belge değil, ama aynı kabuğu kullanıyor. Route grubu URL'e
 * girmediği için `/terms` ve `/privacy` adresleri değişmedi.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="grow">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
