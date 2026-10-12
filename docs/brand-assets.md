# Brand assets — the lockup, the raster, the icons

The rules live in `CLAUDE.md` → "Brand". This file holds the detail behind them. Read it
before touching `logo-mark.tsx`, `brand-lockup.tsx`, `auth-shell.tsx`, or anything under
`src/app/{icon.svg,favicon.ico,apple-icon.png}`.

## The apple icon is also the search logo

`src/app/apple-icon.png` (180 × 180, mark on a dark square) is the `Organization.logo` in
`src/components/seo/structured-data.tsx` since 2026-10-11. The raster lockup was used there
before, but it is white on transparent and Google shows the logo on white — only the red
"AI" would remain. Regenerating the icons changes the search logo too; keep it ≥ 112 px
and readable on white.

## Vector vs. raster — two call sites, two treatments

- The mark is vectorized into `src/components/brand/logo-mark.tsx`; `brand-lockup.tsx`
  pairs it with the `nav.brand` wordmark and sizes in `em`, so proportions hold at any
  font-size. **The vector lockup is used in the navbar only.**
- The **auth shell** (`src/components/auth/auth-shell.tsx`, so both `/login` and `/signup`)
  renders the raster `public/brand/sozlesmeai-logo.png` (**1403 × 287**) through
  `next/image`. This is the project's only `next/image` call site, and three things there
  are load-bearing: intrinsic size + `h-auto w-[220px] lg:w-[300px]` guarantees the
  proportion; `sizes` **must** be set, or the optimizer hands a 3840px variant to a 300px
  box; and the anchor needs `w-fit`, or it stretches across the whole panel.
- **That PNG is a derivative whose alpha was derived from the source's black ground.** The
  master is 24bpp with **no alpha**, so dropping it in raw paints a `#000000` rectangle
  onto an `ink-950` panel.
- Two deviations hold for the **vector** path only: the tagline is dropped, and the red
  "AI" uses palette `brand-red-500` rather than the source's `#FB021A`. The auth shell was
  asked for the source lockup as-is, so **the product shows two different reds** —
  accepted.

## The email logo is a third raster

`public/brand/email-logo.png` (**440 × 90**, ~16 KB, shown at 220 × 45 — 2× for retina) is
the header of every email: `src/lib/email/layout.ts`, the seven Resend templates and the
three `supabase/templates/*.html` load it from the site origin, so its size is fixed —
changing it means editing all of those.

It is built from the **master** `brand/sozlesmeai-logo.png` (1774 × 887, 24bpp, black
ground, tagline included), **not** from the derived `public/brand/sozlesmeai-logo.png`: the
first version (2026-09-29, morning) used the derived file and its black-ground alpha left
the emblem invisible in the owner's mail client. The email raster is therefore **opaque**:
black margins trimmed, every channel lifted to at least `#0d0d0f` so the ground is exactly
the `ink-950` strip, then fitted into 440 × 90 on that colour and palette-compressed. No
alpha means nothing for a client to drop; it only works on the dark strip. Regenerate after
any change to the master:

```
node -e "const s=require('sharp');(async()=>{const {data,info}=await s('brand/sozlesmeai-logo.png').trim({background:'#000000',threshold:30}).toBuffer({resolveWithObject:true});const l=await s(data).composite([{input:{create:{width:info.width,height:info.height,channels:3,background:'#0d0d0f'}},blend:'lighten'}]).toBuffer();const o=await s(l).resize(440,90,{fit:'contain',background:'#0d0d0f'}).removeAlpha().png().toBuffer();await s(o).png({compressionLevel:9,palette:true,colours:64}).toFile('public/brand/email-logo.png')})()"
```

## The Instagram profile picture

`brand/sozlesmeai-instagram.png` (**1080 × 1080**, opaque, square corners — Instagram
crops it to a circle itself) is the **emblem alone**, rendered from the vector path in
`logo-mark.tsx`, not cropped from the master raster (the master's emblem is ~315 px wide and
would blur at 1080). Same colours as the browser icons: `#0d0d0f` ground, `#faf9f7` mark,
no red. The emblem spans **55 %** of the canvas width, centred, so its corners stay well
inside the circle crop. It lives next to the master, not under `public/` — the site never
serves it. It was rendered once (2026-10-06) with puppeteer, using the same parsing as
`export:icons`; re-render with those values if `logo-mark.tsx` changes.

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

The product is **SözleşmeAI** in both locales — a proper noun, so `nav.brand` carries the same value in `tr.json` and `en.json`, and the header wordmark, footer wordmark, `© {year}` line and the public share page all read that one key. **Three copies are hardcoded** because they have no translation context: `src/lib/ai/prompts.ts` (`RULES_TR`/`RULES_EN` name the product to the model), the email logo's `alt` text in `src/lib/email/layout.ts`, and the same `alt` in `supabase/templates/*.html` (the logo itself is `email-logo.png`, re-exported with the artwork). A rename means all of them, plus the `email.*` copy, plus `legal.entity.tradeName` in both message files, plus re-exporting the artwork — the auth screens carry the name as pixels, not text. The contract page footer (preview and PDF) carried the wordmark until 2026-10-12; it was removed on the owner's request and now prints only the page number. The earlier names **Cntrsign** and **agreefork** are retired; the repo is `orkeflow/sozlesmeai`.

- **The three browser icons are GENERATED from `logo-mark.tsx` by `npm run export:icons`, never hand-edited**, and `[locale]/layout.tsx` deliberately declares **no** `icons` metadata field, because the file convention emits those tags and a hand-written field would be a second source. The vector lockup is navbar-only; the auth shell renders the raster PNG through this project's only `next/image` call site. **Why the `.ico` exists at all, the raster's missing alpha channel, the `next/image` traps and the four icon decisions are in `docs/brand-assets.md`** — read it before touching either file.
- `src/components/ui/radio-group.tsx` is a primitive **no screen currently uses** — built for the consent step before it moved to checkboxes. It stays in the kit, is documented in `/style-guide`, and `field.tsx`'s `asGroup` prop (label as a `<p>` wired by `aria-labelledby`, since a `div[role="radiogroup"]` isn't labelable) exists for it. `CheckboxField` is a separate file because it needs a click handler — `field.tsx` must stay server-safe for `/style-guide`.
