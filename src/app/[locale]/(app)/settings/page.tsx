import { setRequestLocale, getTranslations } from "next-intl/server";

import { logoutAction } from "@/actions/auth";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BuyCreditsButton } from "@/components/billing/buy-credits-button";
import { getCurrentUser, getMembershipRole, getOperationCredits, getWorkspaceContext } from "@/lib/dal";
import { isPlatformAdmin } from "@/lib/admin/dal";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
import { contractEquivalents, equivalentMessageKind } from "@/lib/credits/contract-equivalents";
import { PDF_OPERATION } from "@/lib/credits/operations";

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

  /* `isPlatformAdmin` ve `isBillingExempt` AYNI değeri döndürüyor ama ayrı
     iki soru: ilki "admin panelini görebilir mi", ikincisi "ondan ücret alınır
     mı". İkisi de `cache()`li, yani tek sorgu. Ayrımın gerekçesi
     lib/credits/billing-exempt.ts'te. */
  const [currentUser, { workspace, credits }, isAdmin, billingExempt] = await Promise.all([
    getCurrentUser(),
    getWorkspaceContext(),
    isPlatformAdmin(),
    isBillingExempt(),
  ]);

  /* Muaf hesapta kredi kartı HİÇ basılmıyor: bakiye onun için bir sınır
     değil, yükleme yapmasının da sebebi yok. Dolayısıyla maliyet sorguları ve
     rol okuması da yapılmıyor.

     Değilse: bakiye önce SÖZLEŞME cinsinden okunuyor, kredi altına iniyor;
     maliyet okunamazsa (null) karşılık satırı hiç çıkmaz — eksik bir cümle,
     yanlış bir rakamdan iyidir. Satın alma düğmesi cüzdanı değiştirdiği için
     yalnızca workspace admininde görünür (route de 403 ile aynı kontrolü
     yapıyor; buradaki gizleme çalışmayacak bir düğme göstermemek için). */
  const wallet = billingExempt
    ? null
    : await Promise.all([
        getOperationCredits(PDF_OPERATION),
        getMembershipRole(workspace.id),
      ]).then(([pdfCredits, role]) => ({
        equivalents: contractEquivalents(credits.balance, pdfCredits),
        canBuy: role === "admin",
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

        {wallet && (
          <Card>
            <CardHeader>
              <CardTitle>{workspace.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* `!== null`, kısa devre DEĞİL: 0 bir sayı ve JSX onu basar —
                  "0 sözleşme" yerine ekranda çıplak bir 0 görünürdü. Sıfırın
                  kendi cümlesi var (`equivalent.none`). */}
              {wallet.equivalents !== null && (
                <p className="text-body text-stone-600">
                  {tCredits(`equivalent.${equivalentMessageKind(wallet.equivalents)}`, {
                    count: wallet.equivalents,
                  })}
                </p>
              )}
              <p
                className={
                  wallet.equivalents !== null
                    ? "text-helper text-stone-600"
                    : "text-body text-stone-600"
                }
                data-numeric
              >
                {tCredits("balanceValue", { count: credits.balance })}
              </p>
              {returnedFromCheckout && (
                <p className="text-helper text-stone-600">{tCredits("topUp.returned")}</p>
              )}
              {wallet.canBuy && <BuyCreditsButton />}
            </CardContent>
          </Card>
        )}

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
