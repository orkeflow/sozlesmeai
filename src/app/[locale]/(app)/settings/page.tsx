import { setRequestLocale, getTranslations } from "next-intl/server";

import { logoutAction } from "@/actions/auth";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DocumentsCard } from "@/components/settings/documents-card";
import { getCurrentUser, getDocumentBalance, getWorkspaceContext } from "@/lib/dal";
import { isPlatformAdmin } from "@/lib/admin/dal";
import { isBillingExempt } from "@/lib/billing/billing-exempt";
import { DOCUMENT_PACKS, formatTry, perDocumentTry } from "@/lib/billing/price";
import { lemonSqueezyPacksConfigured } from "@/lib/payments/lemonsqueezy/config";

const DATA_LINK_CLASS =
  "text-helper font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950";

export default async function SettingsPage({ params, searchParams }: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  setRequestLocale(locale);
  /* Paket ödeme sayfasından dönüş (`?pack=return`, api/document-packs/checkout). */
  const { pack: packParam } = await searchParams;

  /* Belge paketleri burada alınır (2026-10-14): "Belgelerin" kartı kalan
     belge hakkını gösterir. Tek belge (bir sözleşmenin ilk PDF'i) yine PDF
     ekranından ödenir. Muaf hesaba (platform yöneticisi) kart gösterilmez —
     ondan ücret alınmıyor, yumuşatılmış bir ödeme yüzeyi de görmez. */

  const t = await getTranslations("dashboard");
  const tUserMenu = await getTranslations("dashboard.userMenu");
  const tAdmin = await getTranslations("admin");
  const tData = await getTranslations("dashboard.pages.settings.data");
  const tEntity = await getTranslations("legal.entity");
  const requestHref = `mailto:${tEntity("email")}?subject=${encodeURIComponent(tData("requestSubject"))}`;

  const workspacePromise = getWorkspaceContext();
  const [currentUser, isAdmin, billingExempt, { workspace }, documentBalance] = await Promise.all([
    getCurrentUser(),
    isPlatformAdmin(),
    isBillingExempt(),
    workspacePromise,
    workspacePromise.then(({ workspace: ws }) => getDocumentBalance(ws.id)),
  ]);
  const balance = billingExempt ? null : documentBalance;
  const packs = DOCUMENT_PACKS.map((pack) => ({
    code: pack.code,
    documents: pack.documents,
    price: formatTry(pack.priceTry),
    perDocument: formatTry(perDocumentTry(pack)),
  }));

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

        {!billingExempt && (
          <DocumentsCard
            workspaceId={workspace.id}
            balance={balance}
            packs={packs}
            canBuy={workspace.role === "admin" || workspace.role === "editor"}
            packsAvailable={lemonSqueezyPacksConfigured()}
            returning={packParam === "return"}
          />
        )}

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
