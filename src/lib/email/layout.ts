/**
 * E-posta kabuğu — 2026-09-29'dan beri UYGULAMA ÇALIŞIRKEN KULLANILMIYOR.
 *
 * Uygulama e-postaları artık Resend Templates'ten gidiyor ve tasarımın canlı
 * kopyası Resend panelinde (bkz. docs/email-resend.md "Resend Templates"). Bu
 * dosyanın iki işi kaldı: `scripts/seed-resend-templates.mjs` panelde henüz
 * olmayan bir şablonu buradan tohumlar (değişkenler `{{{VAR}}}` olarak
 * geçirilir), `escapeHtml`/`escapeMultiline` ise gönderimde değişken
 * değerlerini kaçışlar (`templates.ts`). Burada yapılan bir tasarım değişikliği
 * panelde VAR OLAN şablonlara yansımaz.
 *
 * Saf modül (React yok, `server-only` yok, next-intl yok, import yok): düz
 * Node seed betiği bu dosyayı TypeScript olarak doğrudan içe aktarıyor.
 * `supabase/templates/*.html` (hesap e-postaları) AYNI görsel dili elle taşır;
 * orada Go şablonu var, buradan üretilemiyor.
 *
 * TASARIM (design.md §1/§3/§12'nin e-postaya çevirisi):
 * - Tablo tabanlı düzen + satır içi stil: e-posta istemcileri (Outlook başta)
 *   `<style>`, flex ve grid'i güvenilir biçimde uygulamıyor.
 * - Açık zemin, üstte `ink-950` marka şeridi, kenarlık gölgeden baskın.
 * - E-posta başına EN FAZLA TEK kırmızı düğme; düğmenin altında aynı adres
 *   düz metin olarak da var (düğmeyi göstermeyen istemciler için).
 * - Gradyan, gölge, ikon yok. TEK görsel üst şeritteki logo
 *   (`public/brand/email-logo.png`, 440×90, 220×45 gösterilir; 2026-09-29'da
 *   metin wordmark'ın yerine geçti). Çoğu istemci harici görseli varsayılan
 *   olarak engellediği için `alt` şeritte beyaz, kalın "SözleşmeAI" olarak
 *   okunur — engellenen logo boş kutu değil, eski metin wordmark'ı gibi durur.
 *
 * Her dinamik değer `escapeHtml`den geçer: sözleşme başlığı, paylaşım notu ve
 * iletişim mesajı kullanıcı metni.
 */

const COLORS = {
  ink950: "#0d0d0f",
  paper50: "#faf9f7",
  paper100: "#f3f1ee",
  stone200: "#e5e1dc",
  stone600: "#6d6862",
  stone800: "#393633",
  red600: "#c62828",
} as const;

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Çok satırlı kullanıcı metni: kaçışla, satır sonlarını koru. */
export function escapeMultiline(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br>");
}

export type EmailContent = {
  locale: string;
  /** Sitenin mutlak kökü (`siteOrigin()`); logo adresi buradan kurulur. */
  origin: string;
  /** Gelen kutusu önizlemesinde görünen, gövdede görünmeyen tek satır. */
  preheader: string;
  heading: string;
  paragraphs: string[];
  /** Etiket/değer satırları (ör. sözleşme adı). */
  details?: { label: string; value: string }[];
  /** Kullanıcının yazdığı alıntı (paylaşım notu, iletişim mesajı). */
  quote?: { label: string; text: string };
  cta?: { label: string; url: string; fallbackHint: string };
  /** Altbilgi satırları — sırasıyla, küçük ve gri. */
  footer: string[];
};

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.6;color:${COLORS.stone800};">${escapeHtml(text)}</p>`;

  const details = content.details?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-top:1px solid ${COLORS.stone200};border-bottom:1px solid ${COLORS.stone200};">${content.details
        .map(
          (row) =>
            `<tr><td style="padding:10px 0;font-family:${FONT};font-size:13px;color:${COLORS.stone600};width:40%;vertical-align:top;">${escapeHtml(row.label)}</td><td style="padding:10px 0;font-family:${FONT};font-size:14px;font-weight:600;color:${COLORS.ink950};vertical-align:top;">${escapeHtml(row.value)}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const quote = content.quote
    ? `<p style="margin:0 0 6px;font-family:${FONT};font-size:13px;color:${COLORS.stone600};">${escapeHtml(content.quote.label)}</p><div style="margin:0 0 20px;padding:12px 16px;background:${COLORS.paper100};border-left:2px solid ${COLORS.stone200};font-family:${FONT};font-size:14px;line-height:1.6;color:${COLORS.stone800};">${escapeMultiline(content.quote.text)}</div>`
    : "";

  const cta = content.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 12px;"><tr><td style="border-radius:8px;background:${COLORS.red600};"><a href="${escapeHtml(content.cta.url)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(content.cta.label)}</a></td></tr></table><p style="margin:0 0 8px;font-family:${FONT};font-size:12px;line-height:1.5;color:${COLORS.stone600};">${escapeHtml(content.cta.fallbackHint)}<br><a href="${escapeHtml(content.cta.url)}" style="color:${COLORS.stone600};word-break:break-all;">${escapeHtml(content.cta.url)}</a></p>`
    : "";

  const footer = content.footer
    .map(
      (line) =>
        `<p style="margin:0 0 6px;font-family:${FONT};font-size:12px;line-height:1.5;color:${COLORS.stone600};">${escapeHtml(line)}</p>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="${escapeHtml(content.locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(content.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.paper100};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.paper100};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${COLORS.paper50};border:1px solid ${COLORS.stone200};border-radius:10px;">
<tr><td style="background:${COLORS.ink950};padding:18px 28px;border-radius:10px 10px 0 0;"><img src="${escapeHtml(content.origin)}/brand/email-logo.png" width="220" height="45" alt="SözleşmeAI" style="display:block;width:220px;height:45px;border:0;outline:none;text-decoration:none;font-family:${FONT};font-size:18px;font-weight:700;color:#ffffff;"></td></tr>
<tr><td style="padding:28px 28px 12px;">
<h1 style="margin:0 0 16px;font-family:${FONT};font-size:20px;line-height:1.35;font-weight:700;color:${COLORS.ink950};">${escapeHtml(content.heading)}</h1>
${content.paragraphs.map(p).join("")}
${details}
${quote}
${cta}
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid ${COLORS.stone200};">${footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    "SözleşmeAI",
    "",
    content.heading,
    "",
    ...content.paragraphs.flatMap((line) => [line, ""]),
    ...(content.details ?? []).map((row) => `${row.label}: ${row.value}`),
    ...(content.details?.length ? [""] : []),
    ...(content.quote ? [content.quote.label, content.quote.text, ""] : []),
    ...(content.cta ? [`${content.cta.label}: ${content.cta.url}`, ""] : []),
    "—",
    ...content.footer,
  ].join("\n");

  return { html, text };
}
