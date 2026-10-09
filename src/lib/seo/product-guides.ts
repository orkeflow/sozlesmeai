import { getTemplate } from "@/lib/contracts/templates";

/** Public preparation guides describe the product, not legal advice. */
export const PRODUCT_GUIDES = [
  { id: "rental", templateId: "rental", slug: "kira-sozlesmesi-hazirlama", path: "/guides/kira-sozlesmesi-hazirlama" },
  { id: "employment", templateId: "employment", slug: "is-sozlesmesi-hazirlama", path: "/guides/is-sozlesmesi-hazirlama" },
  { id: "service", templateId: "service", slug: "bagimsiz-hizmet-sozlesmesi-hazirlama", path: "/guides/bagimsiz-hizmet-sozlesmesi-hazirlama" },
  { id: "nda", templateId: "nda", slug: "gizlilik-sozlesmesi-nda-hazirlama", path: "/guides/gizlilik-sozlesmesi-nda-hazirlama" },
] as const;

export type ProductGuide = (typeof PRODUCT_GUIDES)[number];
export const GUIDE_PUBLISHED_AT = "2026-10-09";
export const GUIDE_MODIFIED_AT = "2026-10-09";

export function getActiveProductGuides() {
  return PRODUCT_GUIDES.filter((guide) => getTemplate(guide.templateId));
}

export function getProductGuide(slug: string) {
  return getActiveProductGuides().find((guide) => guide.slug === slug);
}
