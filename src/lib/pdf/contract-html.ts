import "server-only";

import { getTranslations } from "next-intl/server";

import { getContractFontDataUrls } from "@/lib/pdf/fonts";
import { buildDocumentBlocks, formatDocumentDate, partyLabels } from "@/lib/contracts/document-model";
import type { ContractSections } from "@/lib/contracts/schema";
import type { AppLocale } from "@/i18n/routing";
import type { FormRequirement } from "@/lib/contracts/form-requirement";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * FR-08 — "başlık, taraflar, tarih ve içerik". Taraf isimleri ayrı bir
 * yapılandırılmış alan olarak şemada yok; "taraflar" bölümü bu bilgiyi metin
 * içinde taşır ve document-model.ts onu görsel olarak önsöz blokuna ayırır.
 *
 * Belge YAPISI contract-document.tsx (ekrandaki ön izleme) ile AYNI kaynaktan
 * (buildDocumentBlocks) gelir — kullanıcının gördüğü, indirdiğidir. Ekrandaki
 * taslak/onay tonları ve "eksik bilgi" notları buraya BİLEREK taşınmaz: PDF
 * nihai belgedir, çalışma izlerini taşımaz.
 *
 * Chromium'a verilecek TAM bir HTML sayfası döndürür (page.setContent).
 * Sayfa numaraları burada DEĞİL, page.pdf()'in footerTemplate'inde —
 * Puppeteer'ın kendi pageNumber/totalPages mekanizması bunun için var.
 *
 * Kenar boşlukları da burada DEĞİL, page.pdf({ margin }) içinde (render.ts):
 * gövdeye verilen bir padding yalnızca ilk sayfaya uygulanır, sonraki
 * sayfalarda metin kağıdın kenarına yapışır.
 *
 * DİL (2026-09-14). Bu dosya "TARAFLAR", "Ad Soyad", "İmza", "Tarih" ve
 * disclaimer'ı Türkçe GÖMÜLÜ basıyordu: `/en` altındaki bir kullanıcı
 * İngilizce bir ekrandan Türkçe bir PDF indiriyordu. Anahtarların hepsi
 * `dashboard.contractScreen.document.*` altında iki dilde ZATEN vardı —
 * ekrandaki ön izleme onları kullanıyordu, PDF kullanmıyordu.
 *
 * `getTranslations({ locale, namespace })` bu rotada güvenli: rota
 * `[locale]` segmentinin DIŞINDA (src/proxy.ts `/api`'yi hariç tutuyor), ama
 * açık-locale formu i18n/request.ts'e `requestLocale` olarak geçiyor, yani
 * dil ile mesaj dosyası ayrışamıyor. Aynı desen: app/global-not-found.tsx.
 */
export async function buildContractHtml(params: {
  title: string;
  versionNo: number;
  generatedAt: Date;
  sections: ContractSections;
  locale: AppLocale;
  /** Şekil şartı notu. Belgenin GÖVDESİNE değil, disclaimer satırının
   *  devamına yazılır — ekrandaki ön izlemeyle birebir aynı yer
   *  (contract-document.tsx `disclaimer` parçası). */
  formRequirement?: FormRequirement | null;
}): Promise<string> {
  const { title, versionNo, generatedAt, sections, locale, formRequirement } = params;
  const t = await getTranslations({ locale, namespace: "dashboard.contractScreen" });
  const fonts = getContractFontDataUrls();
  const blocks = buildDocumentBlocks(sections);

  const bodyHtml = blocks
    .map((block) => {
      if (block.kind === "preamble") {
        const rows = block.lines
          .map((line) =>
            line.label
              ? `<div class="party-row"><span class="party-label">${escapeHtml(line.label)}</span><span class="party-value">${escapeHtml(line.value)}</span></div>`
              : `<div class="party-row"><span class="party-value">${escapeHtml(line.value)}</span></div>`,
          )
          .join("\n");
        return `
        <section class="preamble">
          <h2 class="preamble-heading">${escapeHtml(t("document.partiesHeading"))}</h2>
          ${rows}
        </section>`;
      }
      return `
        <section>
          <h2>${escapeHtml(block.heading)}</h2>
          <p>${escapeHtml(block.body)}</p>
        </section>`;
    })
    .join("\n");

  const parties = partyLabels(blocks);
  // partyLabels() ikiden az rol bulursa boş döner — jenerik başlık, yanlış
  // başlıktan iyidir (bkz. document-model.ts). Yedek artık çeviriden geliyor.
  const [partyOne, partyTwo] =
    parties.length === 2
      ? parties
      : [t("document.signatureParty", { n: 1 }), t("document.signatureParty", { n: 2 })];

  const signatureColumn = (party: string) => `
        <div class="sign-col">
          <p class="sign-party">${escapeHtml(party)}</p>
          <p class="sign-row"><span>${escapeHtml(t("document.signatureName"))}:</span><span class="sign-fill" aria-hidden="true"></span></p>
          <p class="sign-row"><span>${escapeHtml(t("document.signatureSignature"))}:</span><span class="sign-fill" aria-hidden="true"></span></p>
          <p class="sign-row"><span>${escapeHtml(t("document.signatureDate"))}:</span><span class="sign-fill" aria-hidden="true"></span></p>
        </div>`;

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @font-face {
    font-family: "ContractSerif";
    src: url(${fonts.body}) format("woff");
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: "ContractSerif";
    src: url(${fonts.bodyBold}) format("woff");
    font-weight: 700;
    font-style: normal;
  }
  @font-face {
    font-family: "ContractSerif";
    src: url(${fonts.bodyItalic}) format("woff");
    font-weight: 400;
    font-style: italic;
  }
  @font-face {
    font-family: "ContractHeading";
    src: url(${fonts.heading}) format("woff");
    font-weight: 700;
    font-style: normal;
  }
  @page { size: A4; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    font-family: "ContractSerif", serif;
    font-size: 11pt;
    line-height: 1.6;
    color: #393633;
    /* Boşluksuz uzun metin (bağlantı, belge no) sayfadan taşıp KESİLMESİN;
       ön izleme aynı kuralı contract-document.tsx kökünde taşır. */
    overflow-wrap: anywhere;
  }
  h1 {
    font-family: "ContractHeading", sans-serif;
    font-size: 18pt;
    line-height: 1.2;
    text-transform: uppercase;
    letter-spacing: 0.01em;
    text-align: center;
    color: #0d0d0f;
    margin: 0 0 6px;
  }
  .meta {
    font-size: 9pt;
    color: #6d6862;
    text-align: center;
    margin: 0 0 28px;
  }
  section {
    break-inside: auto;
    margin-bottom: 2px;
  }
  h2 {
    font-family: "ContractHeading", sans-serif;
    font-weight: 700;
    font-size: 12pt;
    line-height: 1.35;
    color: #0d0d0f;
    margin: 18px 0 6px;
    /* Başlık asla sayfa sonunda yetim kalmasın. */
    break-after: avoid;
  }
  p {
    margin: 0;
    white-space: pre-wrap;
    text-align: justify;
    hyphens: auto;
    orphans: 2;
    widows: 2;
  }
  .preamble-heading {
    font-size: 10pt;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-top: 0;
  }
  .party-row {
    display: flex;
    gap: 12px;
    margin-bottom: 3px;
  }
  .party-label {
    min-width: 140px;
    font-weight: 700;
    color: #0d0d0f;
  }
  .party-value {
    flex: 1;
  }
  .signatures {
    display: flex;
    gap: 48px;
    margin-top: 48px;
    break-inside: avoid;
  }
  .sign-col {
    flex: 1;
    color: #0d0d0f;
  }
  .sign-party {
    font-family: "ContractHeading", sans-serif;
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #0d0d0f;
    text-align: left;
    margin: 0 0 24px;
  }
  /* İmza tarihi boş bırakılır: imzanın günü belgede bilinmez (FR-04). */
  .sign-row {
    display: flex;
    align-items: baseline;
    gap: 6px;
    text-align: left;
    margin: 0 0 28px;
  }
  .sign-fill {
    flex: 1;
    border-bottom: 1px dotted currentColor;
  }
  .disclaimer {
    margin-top: 32px;
    font-size: 8.5pt;
    line-height: 1.5;
    color: #6d6862;
    text-align: left;
    break-inside: avoid;
  }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p class="meta">${escapeHtml(t("document.version", { versionNo }))} · ${escapeHtml(formatDocumentDate(generatedAt, locale))}</p>
  ${bodyHtml}
  <div class="signatures">
${signatureColumn(partyOne)}
${signatureColumn(partyTwo)}
  </div>
  <p class="disclaimer">${escapeHtml(
    formRequirement && formRequirement !== "simple_written"
      ? `${t("document.disclaimer")} ${t(`formRequirement.documentNote.${formRequirement}`)}`
      : t("document.disclaimer"),
  )}</p>
</body>
</html>`;
}

/** page.pdf({ footerTemplate }) — Puppeteer'ın kendi sayfa numarası sınıfları. */
export function buildContractFooterTemplate(): string {
  return `
    <div style="width: 100%; font-size: 8px; color: #888; padding: 0 16mm; display: flex; justify-content: flex-end; font-family: sans-serif;">
      <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
    </div>`;
}
