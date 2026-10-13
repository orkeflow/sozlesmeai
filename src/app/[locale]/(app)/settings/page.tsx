import { setRequestLocale, getTranslations } from "next-intl/server";

import { logoutAction } from "@/actions/auth";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/dal";
import { isPlatformAdmin } from "@/lib/admin/dal";

const DATA_LINK_CLASS =
  "text-helper font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950";

export default async function SettingsPage({ params }: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  setRequestLocale(locale);

  /* Bu sayfada ÖDEME YOK: ücret sözleşme başına, ilk PDF'te alınıyor
     (2026-09-30'dan beri bakiye de yok). */

  const t = await getTranslations("dashboard");
  const tUserMenu = await getTranslations("dashboard.userMenu");
  const tAdmin = await getTranslations("admin");
  const tData = await getTranslations("dashboard.pages.settings.data");
  const tEntity = await getTranslations("legal.entity");
  const requestHref = `mailto:${tEntity("email")}?subject=${encodeURIComponent(tData("requestSubject"))}`;

  const [currentUser, isAdmin] = await Promise.all([getCurrentUser(), isPlatformAdmin()]);

  return (
    <>
      <PageHeader title={t("pages.settings.title")} description={t("pages.settings.description")} />
      <div className="max-w-lg space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{currentUser.full_name}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-body text-stone-600">{currentUser.email}</p>
          </CardContent>
        </Card>

        {/*
          Saklama ve silme şeffaflığı (docs/privacy-retention-ux.md §3.4).
          Hesap silme işlevi yok; arkasında işlev olmayan bir "Hesabı sil"
          butonu konmaz, gerçek kanal olan destek adresine yönlendirilir.
          Bağlantılar kırmızı değil: bu bir bilgi kartı, eylem değil.
        */}
        <Card>
          <CardHeader>
            <CardTitle>{tData("title")}</CardTitle>
            <CardDescription>{tData("description")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-body leading-relaxed text-stone-800 marker:text-stone-400">
              <li>{tData("contracts")}</li>
              <li>{tData("records")}</li>
              <li>{tData("account")}</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              {/* Düz `<a>`: `@/i18n/navigation`ın `Link`i `mailto:`ya dil öneki eklemeye çalışır. */}
              <a href={requestHref} className={DATA_LINK_CLASS}>
                {tData("requestLink")}
              </a>
              <Link href={{ pathname: "/privacy", hash: "retention" }} className={DATA_LINK_CLASS}>
                {tData("policyLink")}
              </Link>
            </div>
          </CardContent>
        </Card>

        {isAdmin && (
          <Button asChild variant="secondary">
            <Link href="/admin">{tAdmin("adminLink")}</Link>
          </Button>
        )}

        <form action={logoutAction}>
          <Button type="submit" variant="secondary">
            {tUserMenu("signOut")}
          </Button>
        </form>
      </div>
    </>
  );
}
