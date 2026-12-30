import { redirect } from "@/i18n/navigation";

/**
 * "Genel bakış" ekranı 2026-12-30'da kaldırıldı; ilk ekran `/contracts/new`.
 *
 * Rota silinmedi, yönlendirildi: eski yer imleri ve önceden gönderilmiş e-posta
 * onay bağlantıları (`?next=/tr/dashboard`) ölmesin.
 */
export default async function DashboardPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  redirect({ href: "/contracts/new", locale });
}
