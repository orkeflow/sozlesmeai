import { setRequestLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/dashboard/page-header";
import { NewContractWorkbench } from "@/components/dashboard/new-contract-workbench";
import { TemplateGallery } from "@/components/templates/template-gallery";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getWorkspaceContext } from "@/lib/dal";

/**
 * Sözleşme oluşturmanın TEK giriş noktası: hazır şablonla ya da anlatarak.
 * Eskiden bu iki yol ayrı menü öğelerindeydi ("Yeni sözleşme" / "Şablonlar"),
 * dolayısıyla kullanıcı hangisini istediğini tıklamadan önce bilmek zorundaydı.
 *
 * İki yol da aynı yere çıkar (`/contracts/[id]`); tek fark şablon yolunun ilk
 * sürümü de yazması. Bu yüzden çatallanma yalnızca burada, oluşturmadan önce.
 *
 * design.md §5 (ekran başına tek birincil aksiyon): ekrandaki tek kırmızı
 * düğme "Anlatarak" sekmesindeki "Başla". Şablon sekmesinde hiç kırmızı yok —
 * galeri kartlarının CTA'ları bilerek `secondary` ve PageHeader'a `action`
 * verilmiyor.
 */

/**
 * "Başla" düğmesi bir sunucu eylemi tetikliyor ve o eylem ilk görüşme turunu
 * koşturuyor (bkz. `createContractAction`), yani sağlayıcı gecikmesi 5-30 sn.
 * Varsayılan sınırda istek model cevap vermeden kesilir ve kullanıcı sebebi
 * anlaşılmayan bir hata görür — `/interview` ve `/draft` rotalarındaki
 * gerekçenin aynısı. Vercel dışı bir ortamda bu satırın etkisi yoktur.
 */
export const maxDuration = 60;

export default async function NewContractPage({ params }: PageProps<"/[locale]/contracts/new">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("dashboard");
  const tErrors = await getTranslations("errors");
  const { workspace } = await getWorkspaceContext();

  return (
    <>
      <PageHeader
        title={t("pages.newContract.title")}
        description={t("pages.newContract.description")}
      />
      {workspace.role === "viewer" ? (
        <Alert variant="neutral" className="max-w-lg">
          <AlertDescription>{tErrors("unauthorized")}</AlertDescription>
        </Alert>
      ) : (
        <NewContractWorkbench templateSlot={<TemplateGallery />} />
      )}
    </>
  );
}
