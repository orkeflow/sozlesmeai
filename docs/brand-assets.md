# Brand assets — the lockup, the raster, the icons

The rules live in `CLAUDE.md` → "Brand". This file holds the detail behind them. Read it
before touching `logo-mark.tsx`, `brand-lockup.tsx`, `scripts/export-brand-assets.mjs`, or
anything under `src/app/{icon.svg,favicon.ico,apple-icon.png}`.

## The apple icon is also the search logo

`src/app/apple-icon.png` (180 × 180, mark on a dark square) is the `Organization.logo` in
`src/components/seo/structured-data.tsx` since 2026-10-11. The raster lockup was used there
before, but it was white on transparent and Google shows the logo on white — only the red
"AI" would remain. Regenerating the icons changes the search logo too; keep it ≥ 112 px
and readable on white.

## One lockup, one red (2026-12-11)

The owner's brief of 2026-12-11 ("mevcut logoyu profesyonelleştir"): the geometric S stays
untouched; the wordmark is **Inter Tight 700, tracking −0.02em**; the "AI" suffix is
**`brand-ai` `#DC2626`** (a token opened for the logo only — design.md §2); the tagline
"Akıllı Sözleşme Çözümleri" (`nav.brandTagline`) is Inter Tight 500 with **0.05em** tracking
(the master raster's was ≈ 0.2em). Before this, the vector lockup used `brand-red-500` and
the auth/email/watermark rasters the master's `#FB021A`, i.e. the product showed two reds.

- **`BrandLockup` (`src/components/brand/brand-lockup.tsx`) is the only on-screen logo:**
  landing navbar and footer, dashboard sidebar and mobile drawer (slogansız), and the auth
  shell (sloganlı on `lg`, slogansız in the narrow mobile strip — the tagline is 0.36em and
  would fall to ~9 px there). Callers set only font-size and ink colour. The admin sidebar
  ("Yönetici paneli") and the `/s/[token]` header keep plain text.
- Proportions, all in `em` of the wordmark: slogansız mark 1.28em, gap 0.32em, mark centred
  on cap height; sloganlı mark spans name cap-top → tagline baseline (1.389em), gap 0.36em,
  tagline cap-top 0.40em under the name baseline (the "ş" cedilla drops ≈ 0.22em). The same
  numbers live in `scripts/export-brand-assets.mjs` → `LOCKUP`; change both or neither.
- The project no longer has a `next/image` call site; the derived
  `public/brand/sozlesmeai-logo.png` (white-on-alpha, 1403 × 287) was deleted.

## `npm run export:brand` — the files

`scripts/export-brand-assets.mjs` parses the single path out of `logo-mark.tsx` (like
`export:icons`, it stops if there is more than one), sets the text from
`@fontsource/inter-tight` `.woff` files with `opentype.js` (devDependency) and **converts it
to paths**, so the SVGs look the same without the font installed (Figma, Illustrator, social
uploaders). Fontsource puts ASCII/ö/ü/ç in `latin` and ş/ğ/ı in `latin-ext`; the script
picks the subset that has each glyph. PNGs are rasterised from those SVGs with `sharp`.

| File | For | Notes |
| --- | --- | --- |
| `brand/logo/sozlesmeai-logo-light.{svg,png}` | light grounds | ink-950 mark + name, `#DC2626` AI, transparent, PNG 2400 px |
| `brand/logo/sozlesmeai-logo-dark.{svg,png}` | dark grounds | paper-50 mark + name |
| `brand/logo/sozlesmeai-logo-tagline-{light,dark}.{svg,png}` | same, with tagline | tagline stone-600 / stone-400 |
| `brand/logo/sozlesmeai-mark-{ink,paper}.{svg,png}` | mark alone | PNG 1024 px |
| `public/brand/sozlesmeai-logo-light.svg` | landing demo watermark | `WatermarkLayer` greys it with `brightness(0)`; its `aspect-[…]` is the viewBox ratio the script prints |
| `public/brand/email-logo.png` | every email header | see below |
| `brand/sozlesmeai-instagram.png` | Instagram profile | see below |

`brand/sozlesmeai-logo.png` (1774 × 887, 24bpp, black ground) stays as the archived master
— the mark path was vectorised from it — but nothing is generated from it any more.

## The email logo

`public/brand/email-logo.png` (**440 × 90**, shown at 220 × 45 — 2× for retina) is the header
of every email: `src/lib/email/layout.ts` and the three `supabase/templates/*.html` load it
from the site origin by that name, so its size and name are fixed — changing either means
editing all of those (the dashboard templates do **not** need re-pasting when only the
pixels change). It is **opaque**: the dark lockup, left-aligned on an exact `ink-950`
ground, palette-compressed. The first version (2026-09-29) carried alpha and the mark
vanished in the owner's mail client; no alpha means nothing for a client to drop. It only
works on the dark strip.

## The Instagram profile picture

`brand/sozlesmeai-instagram.png` (**1080 × 1080**, opaque, square corners — Instagram crops
it to a circle itself) is the **emblem alone** from the vector path. Same colours as the
browser icons: `#0d0d0f` ground, `#faf9f7` mark, no red. The emblem spans **55 %** of the
canvas width, centred, so its corners stay inside the circle crop. It lives next to the
master, not under `public/` — the site never serves it.

The profile is `https://www.instagram.com/sozlesmeai/`, listed once in `src/lib/social.ts`.
The footer prints it as a line icon (`src/components/brand/instagram-icon.tsx` — lucide 1.x
dropped brand icons, so the old lucide glyph is inlined, stroke 2, `currentColor`, no
Instagram gradient) and the `Organization` JSON-LD reads the same list as `sameAs`.

## The three browser icons are generated

`npm run export:icons` (`scripts/export-brand-icons.mjs`) parses the single `viewBox` + `d`
out of `logo-mark.tsx` and writes `src/app/{icon.svg,favicon.ico,apple-icon.png}`, so the
icon cannot drift from the navbar mark. The script **fails rather than guessing** if the
component ever carries more than one `<path>`.

Four decisions are load-bearing:

1. **The emblem goes in alone, no wordmark.** `BrandLockup` sizes the mark against
   `em`-based type and none of that survives a 16 px square.
2. **`favicon.ico` exists because `icon.svg` cannot cover everything.** Safari <18 and
   Windows pinning want the `.ico`, and so does `src/app/global-error.tsx`, which prints
   its own `<html>` and never receives Next's metadata — the browser asks that page for
   root `/favicon.ico` by itself. It is written by a script rather than by
   `icon.tsx`/`ImageResponse` because the `favicon` file convention is `.ico`-only,
   root-only and **cannot be generated by code**
   (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/app-icons.md`);
   the `.ico` is three PNGs (16/32/48) packed into the container by hand, which every
   browser and Windows Vista+ reads.
3. **`apple-icon.png` is the one variant with square corners** — iOS applies its own
   squircle mask, and a pre-rounded PNG gets clipped twice and keeps a black rim.
4. **Colours are ink-950 ground + paper-50 mark**, i.e. the source lockup's own
   arrangement, which is what makes the icon legible on a light *and* a dark tab strip; no
   red, since the source puts red only in the "AI" suffix. Verified at 1× on both
   tab-strip greys.

`[locale]/layout.tsx` deliberately declares **no** `icons` metadata field — the file
convention emits those tags and a hand-written field would be a second source.


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## Brand

The product is **SözleşmeAI** in both locales — a proper noun, so `nav.brand` carries the same value in `tr.json` and `en.json`, and the header wordmark, footer wordmark, `© {year}` line and the public share page all read that one key. **Three copies are hardcoded** because they have no translation context: `src/lib/ai/prompts.ts` (`RULES_TR`/`RULES_EN` name the product to the model), the email logo's `alt` text in `src/lib/email/layout.ts`, and the same `alt` in `supabase/templates/*.html` (the logo itself is `email-logo.png`, re-exported with the artwork). A rename means all of them, plus the `email.*` copy, plus `legal.entity.tradeName` in both message files, plus re-exporting the artwork (`npm run export:brand` reads `nav.brand`, so the logo files and the email logo carry the name as outlined paths/pixels). The contract page footer (preview and PDF) carried the wordmark until 2026-10-12; it was removed on the owner's request and now prints only the page number. The earlier names **Cntrsign** and **agreefork** are retired; the repo is `orkeflow/sozlesmeai`.

- **The three browser icons are GENERATED from `logo-mark.tsx` by `npm run export:icons`, never hand-edited**, and `[locale]/layout.tsx` deliberately declares **no** `icons` metadata field, because the file convention emits those tags and a hand-written field would be a second source. `BrandLockup` is the only on-screen logo (navbar, footer, dashboard sidebar/drawer, auth shell); the logo files (SVG with text outlined + transparent PNG, light/dark, with/without tagline), the email logo, the watermark SVG and the Instagram picture are generated by `npm run export:brand`. **Why the `.ico` exists at all, the lockup proportions, the generated files and the four icon decisions are in `docs/brand-assets.md`** — read it before touching either.
- `src/components/ui/radio-group.tsx` is a primitive **no screen currently uses** — built for the consent step before it moved to checkboxes. It stays in the kit, is documented in `/style-guide`, and `field.tsx`'s `asGroup` prop (label as a `<p>` wired by `aria-labelledby`, since a `div[role="radiogroup"]` isn't labelable) exists for it. `CheckboxField` is a separate file because it needs a click handler — `field.tsx` must stay server-safe for `/style-guide`.
