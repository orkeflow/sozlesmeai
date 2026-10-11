import { getTranslations } from "next-intl/server";

import { BreadcrumbStructuredData } from "@/components/seo/structured-data";
import { Link } from "@/i18n/navigation";
import type { IndexableRoute } from "@/lib/seo/alternates";

/**
 * Görünür kırıntı yolu + `BreadcrumbList` şeması, TEK girdiden. Önceden rehber
 * sayfası ikisini ayrı yazıyordu ve ekrandaki yol son basamağı (sayfanın
 * kendisi) atlıyordu; şema üç basamak, ekran iki. Aynı props ikisine birden
 * gittiği için artık ayrışamazlar (site yapısı denetimi 2026-10-11).
 *
 * Son basamak bağlantı değil, `aria-current="page"`.
 */
export async function Breadcrumbs({
  locale,
  path,
  label,
  parent,
}: {
  locale: string;
  path: Exclude<IndexableRoute, "">;
  label: string;
  parent?: { path: Exclude<IndexableRoute, "">; label: string };
}) {
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <>
      <BreadcrumbStructuredData locale={locale} path={path} label={label} parent={parent} />
      <nav aria-label={tNav("breadcrumbLabel")} className="text-helper text-stone-600">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/" className="underline underline-offset-4">{tNav("brand")}</Link>
          </li>
          {parent ? (
            <li className="flex gap-2">
              <span aria-hidden="true">/</span>
              <Link href={parent.path} className="underline underline-offset-4">{parent.label}</Link>
            </li>
          ) : null}
          <li className="flex gap-2">
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-ink-950">{label}</span>
          </li>
        </ol>
      </nav>
    </>
  );
}
