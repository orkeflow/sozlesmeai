import "server-only";

import { buildContractFooterTemplate, buildContractHtml } from "@/lib/pdf/contract-html";
import { getPdfProvider } from "@/lib/pdf/provider";
import type { ContractSections } from "@/lib/contracts/schema";
import type { AppLocale } from "@/i18n/routing";
import type { FormRequirement } from "@/lib/contracts/form-requirement";

/**
 * Chromium'un kendi Skia/HarfBuzz metin dizilim motoruyla üretir — bkz.
 * Faz 3 commit mesajındaki @react-pdf/renderer/fontkit'in doğrulanmış
 * Türkçe dotless-ı hatası.
 *
 * Bu dosya artık Puppeteer'ı doğrudan ÇAĞIRMIYOR: render işi
 * `src/lib/pdf/provider/`e taşındı (LLM tarafındaki `getLlmProvider` kalıbının
 * aynısı). Buranın işi belgeyi ve SAYFA POLİTİKASINI tanımlamak — hangi motorun
 * bastığı değil. Dosyanın eski "paylaşılan tarayıcı havuzu Faz 4 sonrasına
 * bırakıldı" notu artık geçersiz: havuz `provider/local.ts` içinde.
 */

/**
 * Kenar boşlukları HTML padding'iyle DEĞİL `page.pdf`e verilerek uygulanır:
 * gövde padding'i yalnızca ilk sayfaya işler, sonraki sayfalarda metin kağıdın
 * kenarına yapışırdı. Alt boşluk altbilgi bandını da karşılıyor.
 */
const PDF_MARGIN = { top: "18mm", bottom: "20mm", left: "16mm", right: "16mm" } as const;

export async function renderContractPdf(params: {
  title: string;
  versionNo: number;
  generatedAt: Date;
  sections: ContractSections;
  /** Belgenin basılacağı dil. `buildContractFooterTemplate()` bunu İSTEMEZ:
   *  yalnızca marka kelimesini (iki dilde aynı) ve Puppeteer'ın kendi
   *  pageNumber/totalPages span'larını taşır. */
  locale: AppLocale;
  formRequirement?: FormRequirement | null;
}): Promise<Buffer> {
  const html = await buildContractHtml(params);

  const provider = await getPdfProvider();
  const result = await provider.render({
    html,
    footerTemplate: buildContractFooterTemplate(),
    format: "a4",
    margin: { ...PDF_MARGIN },
  });

  return result.bytes;
}
