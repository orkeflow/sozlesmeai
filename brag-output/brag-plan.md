# Brag Plan: SözleşmeAI

## What is this app?
A template-based, AI-assisted contract editor in Turkish. You pick a template or describe what you need. The engine asks for the missing facts one question at a time, writes a sectioned A4 draft and flags inconsistencies. You edit it and turn it into a PDF.

## The angle
"Hours of contract reading" is the pain everyone in the target audience knows: freelancers, landlords, small teams. The video opens on exactly that, an endless wall of dense serif contract text. It then cuts to the product doing the reverse. Instead of you hunting through the text, the editor asks you the gaps, writes the clause in front of you, and points at the inconsistencies. The tone is trust, not hype: control stays with the user (the product's own line, "Kontrol sende kalır"). No guarantees and no legal-advice claims.

## Hook (first 2-3 seconds)
A dark ink-950 frame with low-contrast contract paragraphs slowly scrolling upward behind. Two short white lines:
"Saatlerce sözleşme okumak." → "Satır satır eksik aramak."

## Key moments (the middle)
- The interview: the assistant asks about the fee, the user's reply types out, and the yellow "Eksik alan" chip drops in.
- The draft section "Bölüm 4 · Ödeme koşulları" writes itself on the A4 sheet with the "Az önce güncellendi" badge.
- Consistency check: three flags land on a contract page one by one.

## Outro / punchline
"Kontrol sende kalır." → the SözleşmeAI lockup, "İlk belgeni bugün oluştur", one red "Ücretsiz başla" button, sozlesmeai.com, and a small "Hukuki danışmanlık değildir."

## User flow worth showing
Describe the need → answer the engine's question (the missing field is flagged) → the draft clause appears and is flagged / approved.

## Tone
- Preset: polished (with app-store feature clarity)
- Creative direction: "modern, güven veren ve yenilikçi bir LegalTech girişimi" (a modern, trustworthy, innovative LegalTech startup)
- Interpretation: few scenes, confident holds, soft slides and crossfades. Paper-and-ink restraint; red only as the action/importance signal.

## Format: landscape — 1920x1080
## Duration: 23.5s

## Visual identity (from the project — src/app/globals.css, design.md)
- Background: paper-50 #faf9f7 (light scenes), ink-950 #0d0d0f (hook and the chat panel)
- Accent: brand-red-600 #c62828 (≈5% of frame, one red CTA), red-700 #a61b1b
- Text: ink-950 #0d0d0f on light, paper-50 on dark; stone-600 #6d6862 helper text
- States: warning #fff4d6/#8a5a00, success #e8f3ed/#21623f, AI-changed line #fff1f0
- Display font: Inter Tight; contract body: Source Serif 4
- Strongest visual element: the hero panel (hero-panel.tsx) — dark chat column + paper A4 draft
- Bans: no gradients, glow, neon, glass, robot/brain/wand imagery; no "hatasız/garanti/avukat"; no price figure.
- Data: all names and figures are the site's own fictional demo copy (messages/tr.json).

## Share copy (draft)
Saatlerce sözleşme okumak yerine: ihtiyacını anlat, eksikleri SözleşmeAI sorsun, taslağın A4'te şekillensin. sozlesmeai.com

## Audio direction
- Role: warm bed with sparse professional accents
- Music: happy-beats-business-moves-vol-12 (steady, clean, ~110 BPM), volume ~0.3
- Music treatment: 0.4s fade-in, full bed, fade out over the last ~1.5s
- Music cue guidance: preset `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json` (tempo 109.96). Strong cues: 10.93 (draft lands), 13.11 (consistency scene), 18.56 (logo). Beat grid for flags: 13.11 / 14.20 / 15.29 (every other beat — readable text).
- Audio-reactive treatment: subtle — music RMS gently breathes the paper sheet's shadow depth and the hook's background text drift. No glow (brand ban), no visualizer.
- SFX posture: sparse; typing ticks, one drop for the chip, card-slide on the first/last flag, soft impact on the reveal, bell on the logo.
- Restraint rule: never louder than the bed's character; no sound on every element.

## Storyboard

### Scene 1 — Hook — 3.82s (0–3.82)
Ink-950 frame. Dense Source Serif contract paragraphs (fictional, generic clauses) scroll upward at low contrast. "Saatlerce sözleşme okumak." fades/slides in at 0.3s; "Satır satır eksik aramak." at 1.64s in stone-400. Both hold until ~3.6s.
Sequential/interaction: two lines one after the other.
Audio intent: music fades in; calm, a little heavy.
Audio-coupled idea: none.
Transition mood: clean → hard cut to light paper on beat 3.82.

### Scene 2 — Reveal — 3.28s (3.82–7.10)
Paper-50. The verbatim hero line "Şablon seç ya da anlat," / "yapay zekâ belgeni oluştursun", with the second line in brand red. A small "SözleşmeAI" mark sits top-left as a label.
Sequential/interaction: the two lines rise in sequence.
Audio intent: lift.
Audio-coupled idea: soft impact on the reveal.
Transition mood: soft slide → Scene 3.

### Scene 3 — Flow — 6.0s (7.10–13.10)
Split: a dark chat panel on the left ("Yeni sözleşme · Adım 2 / 5 · Eksik bilgiler", "Taslak" badge); a paper A4 sheet on the right.
- The assistant bubble: "Hizmet bedelini ve ödeme takvimini yazar mısın?"
- The user bubble (red-700) types "Toplam 45.000 TL, işe başlarken %50, teslimde %50."
- The warning chip "Eksik alan: Teslim tarihi henüz belirtilmedi." drops in.
- The A4 sheet: "Serbest Çalışma Sözleşmesi", "Bölüm 4 · Ödeme koşulları"; the body "Hizmet bedeli toplam 45.000 TL'dir. Bedelin %50'si işin başlangıcında, kalan %50'si teslimde ödenir." writes in on the #fff1f0 background at 10.93; the "Az önce güncellendi" badge.
Sequential/interaction: simulated typing.
Audio-coupled idea: thinned key ticks on typing; a drop on the chip.
Transition mood: slide → Scene 4.

### Scene 4 — Consistency check — 5.46s (13.10–18.56)
Left: the title "Tutarlılık kontrolü" + the verbatim feature body (short). Right: a contract page with three underlined spots; flags land one by one on 13.11/14.20/15.29: "Taraf adlarındaki farklılıklar", "Çelişen tarihler", "Tutmayan ödeme takvimi". The full set holds ≥1.5s, then "Kontrol sende kalır." and the badge flipping "Taslak" → "Onayladın".
Sequential/interaction: three flags, every other beat.
Audio-coupled idea: card-slide on the first and last flag.
Transition mood: soft crossfade → Scene 5.

### Scene 5 — Outro — 4.94s (18.56–23.50)
Paper-50, centered lockup: the logo mark + "SözleşmeAI" lands at 18.56. "İlk belgeni bugün oluştur", one red "Ücretsiz başla" button, "sozlesmeai.com", and a small "Hukuki danışmanlık değildir." Long hold; music fades.
Audio-coupled idea: a bell on the logo.

**Music mood for this video:** steady, clean, confident
**Audio summary:** a calm bed rises from the heavy hook into a clean pulse, with sparse product sounds, and resolves on one bell under the logo.
