# Hyperframes Composition Brief: SözleşmeAI

## Objective
Create a short launch-style brag video for SözleşmeAI, centred on its main value proposition: no more hours of reading contracts.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: landscape — 1920x1080, 30fps
- Duration: 23.5 seconds

## Source Material
- Project root: `C:\Users\secca\Desktop\d\sozlesmeai`
- Primary files read: `messages/tr.json` (hero, features, trust, finalCta, footer), `src/components/landing/hero-panel.tsx`, `src/app/globals.css`, `src/components/brand/logo-mark.tsx`, `CLAUDE.md` / `design.md` rules
- Product name: SözleşmeAI
- Tagline / strongest claim: "Şablon seç ya da anlat, yapay zekâ belgeni oluştursun"
- Key UI to recreate: the hero panel (dark chat column with the assistant/user bubbles + the "Eksik alan" chip; a paper draft with the AI-changed line and the badges)
- Copy that must appear verbatim: the hero line; the hero.panel strings; "Tutarlılık kontrolü"; "Kontrol sende kalır."; "İlk belgeni bugün oluştur"; "Ücretsiz başla"; "Hukuki danışmanlık değildir."

## Creative Direction
- Tone preset: polished
- Creative direction: modern, trustworthy, innovative LegalTech startup
- Interpretation: restraint; few elements, big type, soft slides; red only for action/importance
- Angle / hook / outro: see brag-plan.md
- Avoid: generic SaaS language, abstract filler, gradients, glow, glass, neon, robot/brain imagery, guarantee wording, price figures

## Visual Identity
- Background: #faf9f7 (paper-50) / #0d0d0f (ink-950); panels #151518 / #222226
- Text: #0d0d0f, #393633, #6d6862; on dark #faf9f7, #aaa49d
- Accent: #c62828, #a61b1b
- Display font: Inter Tight (local woff2); contract: Source Serif 4 (local woff2)
- Radii 10–20px, borders over shadows, one soft card shadow

## Storyboard
1. Hook — 3.82s — the dark wall of contract text; "Saatlerce sözleşme okumak." / "Satır satır eksik aramak."
2. Reveal — 3.28s — the hero line with the red second half
3. Flow — 6.0s — the chat question, the typed answer, the missing-field chip, the draft clause writing in
4. Consistency — 5.46s — three flags on beat; "Kontrol sende kalır."; Taslak → Onayladın
5. Outro — 4.94s — the logo lockup, CTA, domain, disclaimer

## Audio
- Music: `assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`, 0.3, volume automation fade-in 0.4s / fade-out 22.0→23.5
- Cue source: the bundled preset (strong cues 10.93, 13.11, 18.56; the flag grid 13.11/14.20/15.29)
- Audio-reactive: `assets/data/audio-data.js` (bass, rms per frame) → the paper sheet's shadow depth and the hook text drift, subtle
- SFX: keypress-*.wav (typing, thinned), interface/drop_001 (the chip), casino/card-slide-1 (the flags), impact/impactSoft_medium_001 (the reveal), impact/impactBell_heavy_000 (the logo); 0.55–0.7
- SFX analysis guidance: `<brag skill>/assets/sfx/sfx-analysis.md`

## Hyperframes Instructions
A standalone single-file composition, one paused GSAP timeline, local fonts and assets, `npx hyperframes check` as the gate.
