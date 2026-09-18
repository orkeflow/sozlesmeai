import { setRequestLocale, getTranslations } from "next-intl/server";

import { logoutAction } from "@/actions/auth";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyCreditsButton } from "@/components/billing/buy-credits-button";
import { getCurrentUser, getMembershipRole, getOperationCredits, getWorkspaceContext } from "@/lib/dal";
import { isPlatformAdmin } from "@/lib/admin/dal";
import { contractEquivalents, equivalentMessageKind } from "@/lib/credits/contract-equivalents";

export default async function SettingsPage({ params, searchParams }: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  setRequestLocale(locale);

  /* Creem ödeme sonrası buraya döndürür ve adrese `checkout_id` ekler. Bu
     BİR BAŞARI KANITI DEĞİLDİR — kredi yalnızca webhook geldiğinde yazılır ve
     kullanıcı bu sayfaya hiç dönmeyebilir. Bu yüzden metin de bir iddia
     taşımaz ("tamamlandıysa..."): uydurulmuş bir bağlantı, kullanıcıya
     ödeme yapılmış izlenimi veremez. */
  const returnedFromCheckout = Boolean((await searchParams).checkout_id);

  const t = await getTranslations("dashboard");
  const tCredits = await getTranslations("dashboard.credits");
  const tUserMenu = await getTranslations("dashboard.userMenu");
  const tAdmin = await getTranslations("admin");

  const [currentUser, { workspace, credits }, isAdmin, aiPdfCredits, templatePdfCredits] =
    await Promise.all([
      getCurrentUser(),
      getWorkspaceContext(),
      isPlatformAdmin(),
      getOperationCredits("pdf_generate_ai"),
      getOperationCredits("pdf_generate_template"),
    ]);

  /* Bakiye önce SÖZLEŞME cinsinden okunuyor, kredi altına iniyor. Maliyetler
     okunamazsa (null) karşılık satırı hiç çıkmaz ve sayfa bugünkü davranışına
     düşer — eksik bir cümle, yanlış bir rakamdan iyidir. */
  const equivalents = contractEquivalents(credits.balance, aiPdfCredits, templatePdfCredits);

  /* Satın alma cüzdanı değiştirdiği için yalnızca workspace admini görür —
     route de aynı kontrolü yapıyor (403), buradaki gizleme yalnızca
     çalışmayacak bir düğme göstermemek için. */
  const canBuy = (await getMembershipRole(workspace.id)) === "admin";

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

        <Card>
          <CardHeader>
            <CardTitle>{workspace.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {equivalents && (
              <p className="text-body text-stone-600">
                {tCredits(`equivalent.${equivalentMessageKind(equivalents)}`, equivalents)}
              </p>
            )}
            <p
              className={equivalents ? "text-helper text-stone-600" : "text-body text-stone-600"}
              data-numeric
            >
              {tCredits("balanceValue", { count: credits.balance })}
            </p>
            {returnedFromCheckout && (
              <p className="text-helper text-stone-600">{tCredits("topUp.returned")}</p>
            )}
            {canBuy && <BuyCreditsButton />}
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
