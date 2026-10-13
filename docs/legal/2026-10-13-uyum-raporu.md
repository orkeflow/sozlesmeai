# Kanuni ilkeler ve mevzuat uyumluluk raporu — Txt.md Phase 4

- **Run:** `/lawyer audit` plus statute verification and the first `watch` triage. Started 2026-10-13, finished 2026-10-14. The filename keeps the 13th because it is referenced elsewhere.
- **Branch:** `legal/template-audit` (worktree `sozlesmeai-legal`).
- **Read-only for product code:** no edit to `src/**`, `messages/**`, prompts or migrations.
- **Written in this run:**
  - `docs/legal/statutes.md`;
  - `docs/legal/watchlist.json` (§7);
  - `docs/legal/statute-snapshots.json` (new);
  - `Hazır Şablonlar/_oneriler/{rental,employment,nda,service}.tr.md`;
  - the export output of `npm run export:templates`;
  - `docs/legal/log.md`, `docs/legal/state.json`;
  - this file.
- **Language:** rationale in English. Proposed contract and copy text is Turkish and is the exact text to paste.

---

## 1. Sources actually read

| Source | URL / access | Date read | What was read |
| --- | --- | --- | --- |
| TBK 6098, consolidated | `https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=1&MevzuatNo=6098&MevzuatTertip=5` | 2026-10-14 | Arts. 12, 14, 15, 115, 146, 179, 180, 182, 237, 315, 322, 323, 334, 339, 341–344, 346–348, 350–352, 393, 396, 470, 484, 502, 512, 583, 584 — verbatim |
| İş K. 4857, consolidated | same pattern, `MevzuatNo=4857&MevzuatTertip=5` | 2026-10-14 | Arts. 8, 11, 14, 15, 17, 22, 32, 37, 41, 53, 63 |
| HMK 6100 | `MevzuatNo=6100&MevzuatTertip=5` | 2026-10-14 | Arts. 12, 17, 200 |
| İş Mah. K. 7036 | `MevzuatNo=7036&MevzuatTertip=5` | 2026-10-14 | Art. 6 |
| KVKK 6698 | `MevzuatNo=6698&MevzuatTertip=5` | 2026-10-14 | Arts. 4, 5, 7, 10, 11, 13 |
| TKHK 6502 | `MevzuatNo=6502&MevzuatTertip=5` | 2026-10-14 | Arts. 16, 48 |
| KTK 2918 | `MevzuatNo=2918&MevzuatTertip=5` | 2026-10-14 | Art. 20 (whole), footnotes 17–20 |
| Noterlik K. 1512 | `MevzuatNo=1512&MevzuatTertip=5` | 2026-10-14 | Arts. 60, **61/A**, 84, 89 and the heading above 89 |
| TTK 6102 | `MevzuatNo=6102&MevzuatTertip=5` | 2026-10-14 | Arts. 12, 22, 82, 595 |
| FSEK 5846 | `MevzuatNo=5846&MevzuatTertip=3` | 2026-10-14 | Art. 52 |
| TMK 4721 | `MevzuatNo=4721&MevzuatTertip=5` | 2026-10-14 | Arts. 705, 706 |
| VUK 213 | `MevzuatNo=213&MevzuatTertip=4` | 2026-10-14 | Art. 253 |
| Mesafeli Sözleşmeler Yönetmeliği | `MevzuatTur=7&MevzuatNo=20237&MevzuatTertip=5` | 2026-10-14 | Arts. 5, 15, 20 |
| Resmî Gazete 08.10.2026 (33394), item 6 | `https://www.resmigazete.gov.tr/eskiler/2026/10/20261008-6.pdf` (scanned PDF, read page by page) | 2026-10-14 | KVKK Kurul ilke kararı 2026/2035, full text |
| Resmî Gazete 10.10.2026 (33396), item 19 | `https://www.resmigazete.gov.tr/eskiler/2026/10/20261010-19.htm` | 2026-10-14 | TTK 376 Tebliğ amendment, full text |
| Resmî Gazete 11.10.2026 (33397), item 4 | `https://www.resmigazete.gov.tr/eskiler/2026/10/20261011-4.htm` | 2026-10-14 | VUK Genel Tebliği No. 596, scope articles |
| Resmî Gazete indexes 05–13.10.2026 | `npm run check:statutes -- --skip-articles --since 2026-10-05 --until 2026-10-13` | 2026-10-14 | 9 issues, 3 hits, 0 review, 0 unreachable |
| Notary immovable-sale start date | WebSearch: tkgm.gov.tr announcement PDF, hurriyet.com.tr, hukukihaber.net | 2026-10-14 | **Secondary only**: operational start 4 July 2023, statutory start 1 July 2023 (Presidential decision 6616) |
| Live DB policy | `select code, section_keys, form_requirement from contract_types order by code;` on `oiwhiabqcfjelawnuivc` (read-only) | 2026-10-14 | 9 rows |
| Repo | the four templates; `interview-prompts.ts` (`CORE_RULES_TR`, `JURISDICTION_TR`, `TYPE_RULES_TR`); `contract-rules.ts`; `draft-tool.ts`; `suggest-tool.ts`; `prompts.ts`; `messages/tr.json` (`dashboard.contractScreen.formRequirement.*`, `document.disclaimer` and the other disclaimers); `src/app/llms.txt/route.ts`; `contract-document.tsx:353`; `src/lib/pdf/contract-html.ts:251` | 2026-10-14 | — |

How mevzuat.gov.tr was reached:
- Both the whole-document dump (scratch) and `npm run check:statutes` parsed every source on the first try.
- The Resmî Gazete host failed DNS once (`ENOTFOUND`) and resolved on retry.

**Gates.** `npm run check:templates` was green (4 templates, the key lists printed) and `npm run check:i18n` was green (1311 keys). `npm run export:templates` was OK: 4 templates, 5 files. The two new-article proposals (`nda.mutual`, `service.intellectual_property`) were recognised as additions.

**Live DB vs templates.** `section_keys` for `employment`, `nda`, `rental` and `service` match the key lists printed by `check:templates` exactly. `form_requirement` by code:
- `employment` → `written_mandatory`;
- `real_estate_sale` → `official_deed`;
- `vehicle_sale` and `limited_share_transfer` → `notarized`;
- `surety` → `handwritten_surety`;
- every other code → `simple_written`.

---

## 2. Summary

| # | Finding | Priority | Needs | Fixable without migration? |
| --- | --- | --- | --- | --- |
| F1 | `formRequirement.documentNote.written_mandatory` printed unconditionally on every employment preview and PDF: "belge taraflarca imzalanmadıkça hüküm doğurmaz" | **canlı kusur** | copy edit (`messages/tr.json`) | **yes** |
| F2 | `official_deed` copy says the sale is valid "yalnızca tapu…" and cites TBK 237 for it; since 1 July 2023 a notary may also make the sale (Noterlik K. 61/A) | **canlı kusur** | copy edit (2 keys) + prompt edit (`TYPE_RULES_TR.real_estate_sale`) | **yes** |
| F3 | `documentNote.handwritten_surety` / `kinds.handwritten_surety` say the "müteselsil" wording must always be handwritten, and that spousal consent is always required | **canlı kusur** (documentNote) / orta (kinds) | copy edit (2 keys) | **yes** |
| F4 | `kinds.written_mandatory` second sentence: "ıslak imzalı", and "bu türde" reads as all employment contracts | orta | copy edit | **yes** |
| F5 | Employment `workplace`: remote/hybrid content that İş K. 14/5 says the contract contains is pushed to an undefined "ayrıca" writing | orta | existing-article edit | **yes** |
| F6 | Rental `subject`: "sözleşmede öngörülen kullanım amacı" — no purpose recorded anywhere | orta | existing-article edit (+2 fields, labels) or copy-only option B | **yes** |
| F7 | Service `payment`: per-month vs total, and VAT, both unanswered | orta | existing-article edit + 2 fields + labels | **yes** |
| F8 | KVKK Board principle decision 2026/2035: no rule stops the AI from writing a blanket e-mail-monitoring consent clause into an employment contract | orta | prompt edit (`contract-rules.ts` `BY_TYPE.employment`) | **yes** |
| F9 | Employment `final_provisions`: "işçiye" (the role is "Çalışan" everywhere else); employer's copy unstated | düşük | existing-article edit | **yes** |
| F10 | NDA `term`: no statement that the fixed period does not end statutory protection | düşük | existing-article edit | **yes** |
| F11 | Rental `depositAmount` not checked against three months' rent; document then contradicts itself | düşük | form-side code (warning) | **yes** |
| F12 | `kinds.notarized` is shared by vehicle sale and limited share transfer and omits general-assembly approval (TTK 595/2) | düşük | copy edit (or per-code copy, code change) | **yes** |
| F13 | Dead message key `items.rental.fields.paymentMethod.options.cash` ("elden ödeme") | düşük (housekeeping) | copy edit | **yes** |
| P1 | AI path drafts full text for the four form-bound codes; `/draft` has no form gate; `contract-rules.ts` has no rules for them | **ürün kararı** | product decision (+ code) | depends |
| P2 | No satış vaadi type | **ürün kararı** | copy (now possible) or new code + migration | copy: yes |
| P3 | `property_type` documented as the branching example; `getFields` is flat | **ürün kararı** | code or comment | yes |
| P4 | NDA `mutual` (one-way only) | **ürün kararı** | new article + `section_keys` migration + field + render change | **no** |
| P5 | Service `intellectual_property` (and no `special_terms` in `service`) | **ürün kararı** | new article(s) + `section_keys` migration + fields | **no** |
| P6 | Employment template cannot produce a fixed-term contract or a probation clause | **ürün kararı** (düşük) | fields + article edits (or a new key) | partly |
| P7 | Optional NDA penalty clause | **ürün kararı** (düşük) | field + new article key or render change | partly |

The three live defects (F1–F3) are all **copy-only fixes in `messages/tr.json`**, plus one prompt line for F2. None needs a migration or a template change.

Each of the three is a `documentNote.*` string — F1 `written_mandatory`, F2 `official_deed`, F3 `handwritten_surety` — and `documentNote.*` is appended to the disclaimer line on the document itself, in the preview and the PDF alike. F2 and F3 reach documents only on the AI path, since those codes have no template; F1 reaches every employment document, template-made or AI-made.

---

## 3. Findings

### F1 — `documentNote.written_mandatory` (canlı kusur)

**Finding.** `dashboard.contractScreen.formRequirement.documentNote.written_mandatory` reads:

> Bu türde yazılı şekil zorunludur; belge taraflarca imzalanmadıkça hüküm doğurmaz.

It is appended to the disclaimer line on **every** employment document, in the preview (`contract-document.tsx:353`) and in the PDF (`src/lib/pdf/contract-html.ts:251`). Every employment contract has `form_requirement = written_mandatory` in the DB, and the template always prints a belirsiz süreli contract.

**Legal basis** (all `verified 2026-10-14`, mevzuat.gov.tr consolidated):
- İş K. 8/1: "İş sözleşmesi, Kanunda aksi belirtilmedikçe, özel bir şekle tâbi değildir."
- 8/2: writing is mandatory only for contracts "Süresi bir yıl ve daha fazla olan".
- 11/1: a fixed-term contract is one "yazılı şekilde yapılan".
- 8/3: without a written contract the employer must give a written document of the conditions within two months. The statute therefore expects unwritten employment contracts to exist and to bind.
- Neither 8/2 nor 11/1 states a validity consequence. "hüküm doğurmaz" is the TBK 12/2 formula for validity forms, which İş K. does not adopt here.

The note tells an employee whose contract is unsigned, or oral and under one year, that it "has no effect". The statute says the opposite. A clause that contradicts a mandatory rule is worse than silence (charter), and this one is printed on the paper.

**Proposed update** (copy edit only; replace the value):

```text
Süresi bir yıl ve daha uzun olan ya da belirli süreli iş sözleşmeleri yazılı yapılmalıdır; bu durumda belgenin taraflarca imzalanması gerekir.
```

- No article number in the note: it sits inside the disclaimer line, and F4's alert carries the numbers.
- No validity claim.
- Conditional, as `CLAUDE.md` "Form requirements" requires.

**Needs:** `messages/tr.json` edit → `npm run check:i18n` → `rm tsconfig.tsbuildinfo` → `npx tsc --noEmit`. No migration.

### F2 — `official_deed` copy: "yalnızca tapu" (canlı kusur)

**Finding.** Two message values and one prompt line say an immovable sale is valid only at the land registry, and cite TBK 237 for that:
- `dashboard.contractScreen.formRequirement.kinds.official_deed` (workbench alert): "Taşınmaz satışı **yalnızca tapu müdürlüğünde** düzenlenen resmî senetle geçerlidir (TBK m.237). …"
- `dashboard.contractScreen.formRequirement.documentNote.official_deed` (printed on the document, preview + PDF): "Taşınmaz satışı **yalnızca tapuda** düzenlenen resmî senetle geçerlidir; bu metin resmî senedin yerini tutmaz."
- `TYPE_RULES_TR.real_estate_sale` (`src/lib/ai/interview-prompts.ts:120`), which the model may repeat to the user: "TBK m.237 uyarınca TAPU MÜDÜRLÜĞÜNDE resmî senetle yapılmadıkça geçerli DEĞİLDİR".

**Legal basis:**
- TBK 237/1 (`verified 2026-10-14`) says only "resmî şekilde düzenlenmesi şarttır"; it names no authority.
- Noterlik K. 61/A (`verified 2026-10-14`, added by 7413 in 2022): "Taşınmaz satış sözleşmesi noterler tarafından da yapılabilir."
- 60/3 (`verified 2026-10-14`) lists "taşınmaz satış sözleşmesi yapmak" among notaries' duties.
- The notary records the signed contract in the land-registry system; the land registry registers it.
- TMK 705/1 (`verified 2026-10-14`): ownership passes on registration.
- In force since 1 July 2023, operational since 4 July 2023 — both dates **secondary-sourced** (tkgm.gov.tr announcement, press).

The citation points at text that does not contain the claim. The claim has been false since mid-2023. The practical harm is low, because the user is sent to an authority that can still do the sale. It is still a false statement printed on the document, so it is flagged as a live defect, not polish.

**Proposed update** (copy edit only):

`kinds.official_deed`:
```text
Taşınmaz satışı resmî şekilde yapılmadıkça geçerli değildir (TBK m.237/1). Resmî satış tapu müdürlüğünde veya noterde yapılır (Noterlik K. m.61/A); mülkiyet tapu siciline tescille geçer (TMK m.705). Harici olarak imzalanan bir satış sözleşmesi mülkiyeti geçirmez.
```

`documentNote.official_deed`:
```text
Taşınmaz satışı ancak tapu müdürlüğünde veya noterde resmî şekilde yapılırsa geçerlidir; bu metin resmî satış sözleşmesinin yerini tutmaz.
```

`TYPE_RULES_TR.real_estate_sale` (prompt edit; the static block is already cached, so no new `cache_control` block):
```text
Taşınmaz satışı: TBK m.237/1 uyarınca RESMÎ ŞEKİLDE (tapu müdürlüğünde veya noterde; Noterlik K. m.61/A) yapılmadıkça geçerli DEĞİLDİR; harici satış sözleşmesi mülkiyeti geçirmez. Taşınmaz satış vaadi de resmî şekilde, noterde düzenleme şeklinde yapılmadıkça geçerli olmaz (TBK m.237/2; Noterlik K. m.60/3, m.89). Bilgileri yine de topla, ama kullanıcıya bu belgenin resmî işlemin yerine geçmediğini hatırlat ve satış vaadi/kaparo niyetini netleştir.
```

`TYPE_RULES_EN.real_estate_sale` carries the same error but is unreachable while the only locale is `tr`. The charter says not to extend `*_EN` blocks, so the owner decides whether to mirror the fix there or leave it.

**Needs:** messages edit (the gate as in F1), plus `interview-prompts.ts` edit → `npx tsc --noEmit` → `npm run lint`. No migration; `form_requirement = official_deed` stays correct.

### F3 — surety copy: "müteselsil" and spousal consent stated unconditionally (canlı kusur for the note)

**Finding.**
- `documentNote.handwritten_surety` (printed on surety documents): "Kefalette azami miktar, tarih **ve müteselsil kefil ibaresi** kefilin el yazısıyla yazılmalıdır; bu metin tek başına yeterli değildir."
- `kinds.handwritten_surety` (alert): "… azami miktar, kefalet tarihi **ve müteselsil kefil olma iradesi** kefilin kendi el yazısıyla yazılmalıdır (TBK m.583). **Evli kefil için eşin yazılı rızası da aranır** (TBK m.584). …"

**Legal basis:**
- TBK 583/1 (`verified 2026-10-14`) requires the handwritten capacity wording only "müteselsil kefil olması durumunda".
- TBK 584 (`verified 2026-10-14`) has exceptions:
  - 584/1: a court separation decision or a statutory right to live apart;
  - 584/2: later changes that do not increase liability;
  - 584/3 (added by 6455, 2013): sureties given by a registered business owner or company partner/manager for the business, by registered artisans for their trade, and certain subsidised and cooperative credits.

A note telling an **ordinary** (adi) surety to handwrite "müteselsil" pushes them towards the heavier joint liability. That is a wrong statement with a real downside, so the printed note is a live defect. The spousal-consent overstatement is safe in direction but inaccurate (`orta`).

**Proposed update** (copy edit only):

`documentNote.handwritten_surety`:
```text
Kefalette azami miktar ve kefalet tarihi, müteselsil kefalette ayrıca bu sıfat kefilin el yazısıyla yazılmalıdır; bu metin tek başına yeterli değildir.
```

`kinds.handwritten_surety`:
```text
Kefalette kefilin sorumlu olacağı azami miktar ile kefalet tarihi, müteselsil kefalette ayrıca bu sıfat kefilin kendi el yazısıyla yazılmalıdır (TBK m.583). Evli kefil için, kanundaki istisnalar dışında, eşin en geç sözleşme kurulurken verilmiş yazılı rızası aranır (TBK m.584). Yazdırılmış bir metin bu şartları tek başına karşılamaz.
```

`TYPE_RULES_TR.surety` is already correct ("müteselsil kefalette o ibare de el yazısıyla olmalı").

**Needs:** messages edit only.

### F4 — `kinds.written_mandatory` second sentence (orta)

**Finding.** Current value:

> Bir yıl ve daha uzun süreli iş sözleşmeleri ile belirli süreli iş sözleşmelerinin yazılı yapılması zorunludur (İş K. m.8/2, m.11/1). Sözleşmenin ıslak imzalı yazılı bir nüshası olmadan sözlü anlaşma bu türde yeterli değildir.

The first sentence is now conditional and correct. The second has two problems:
- "ıslak imzalı" overstates the law. TBK 14/2 and 15/1 (`verified 2026-10-14`) give a secure electronic signature the effect of a handwritten one. This is not a reason to mention e-signature, which is a cancelled capability; simply drop the adjective.
- "bu türde" can be read as all employment contracts, which reintroduces the İş K. 8/1 problem from F1.

It is shown only in the workbench alert, never printed, so it is `orta`, not a live defect.

**Proposed update** (copy edit only):
```text
Süresi bir yıl ve daha uzun olan iş sözleşmelerinin yazılı yapılması zorunludur (İş K. m.8/2); belirli süreli iş sözleşmesi de kanunda yazılı olarak yapılan sözleşme olarak tanımlanır (İş K. m.11/1). Bu hâllerde taraflarca imzalanmış yazılı bir nüsha bulunmalıdır. Diğer iş sözleşmeleri, kanunda aksi belirtilmedikçe özel bir şekle tabi değildir (İş K. m.8/1); yazılı sözleşme yapılmazsa işveren en geç iki ay içinde çalışma koşullarını gösteren yazılı bir belge vermekle yükümlüdür (İş K. m.8/3).
```

### F5 — Employment `workplace`: remote work (orta)

**Finding.** The shipped sentence is "Uzaktan veya hibrit çalışma varsa çalışma yeri, araçlar, giderler, iletişim ve iş sağlığı ve güvenliği koşulları ayrıca yazılı olarak belirlenir."

İş K. 14/5 (`verified 2026-10-14`) says the remote-work contract **contains** the job definition, manner, duration and place, wage and payment, the equipment provided and the duties to protect it, communication, and general and special conditions. 14/6 adds equal treatment and the employer's health-and-safety duties.

**Proposed update:** `_oneriler/employment.tr.md` → `## workplace`, with exact text and rationale. Existing-article edit, no migration. Avukat teyidi önerilir: whether a signed annex satisfies "sözleşmede yer alır" is doctrine.

### F6 — Rental `subject`: dangling "kullanım amacı" (orta)

**Finding.** This 2026-09-18 proposal is still valid, see `_oneriler/rental.tr.md` → `## subject`. Basis: TBK 339 (`verified 2026-10-14`) — the residential/roofed-workplace rules the template states (342, 346, 347) apply only to those categories, and not to temporary-use lets of six months or less.

**Proposed update:**
- Option A: two fields (`propertyType`, `usagePurpose`) and the article text. No migration.
- Option B: a copy-only last sentence. Exact Turkish in the proposal file.

### F7 — Service `payment`: per-month vs total; VAT (orta)

**Finding.** With `paymentSchedule = monthly` the document reads "Hizmet bedeli 120000 TL olarak kararlaştırılmıştır. Ödeme planı: aylık." That can mean 120 000 a month or 120 000 in monthly instalments. VAT status is deferred to "ayrıca yazılı olarak netleştirilir". No mandatory rule is breached; this is ambiguity built into the signed text.

**Proposed update:** `_oneriler/service.tr.md` → `## payment`, with `feeBasis` and `vatStatus` fields. No migration.

### F8 — KVKK Board principle decision 2026/2035 → employment drafting rule (orta)

**Finding.** The decision (RG 08.10.2026/33394, Karar No 2026/2035 of 16/09/2026) covers employer monitoring of corporate e-mail and other work communication channels. Read in full; quotes verbatim:
- Monitoring is personal-data processing "içeriğe erişilmeksizin yalnızca trafik/log kayıtlarının işlenmesi hâlinde dahi" (item 1).
- "yalnızca kurumsal e-posta hesabının işveren tarafından denetlenebileceği şeklindeki genel nitelikli bildirimlerin 'bilgilendirme' koşulunu sağlamayacağı ve … aydınlatma yükümlülüğünün yerine getirildiği sonucunu doğurmayacağı" (item 7).
- "çalışanın açık rızasının kural olarak e-posta denetimi bakımından … öncelikli hukuki dayanak olarak esas alınmaması gerektiği" (item 8). The processing can rest on KVKK 5/2-(ç), (e) or (f) depending on the facts.
- Aydınlatma must state the legal basis, purpose, scope, traffic vs content, when content may be accessed, the retention period and the art. 11 rights (item 6).

The shipped employment template is fine: `confidentiality` already says "bu hüküm tek başına açık rıza … oluşturmaz", and it has no monitoring clause. The gap is the AI path. If a user asks for "işveren kurumsal e-postayı denetleyebilir, çalışan buna açık rıza verir", nothing in `contractDraftingRules('employment')` stops the model from writing exactly the sentence the Board calls insufficient. The COMMON rule ("genel açık rıza ekleme") points the right way but does not name the case.

**Proposed update** — prompt edit: append one line to `BY_TYPE.employment` in `src/lib/ai/contract-rules.ts`. It is not a `cache_control` block (`draft-tool.ts` sends no `cacheable`; `prompts.ts`/`suggest-tool.ts` embed the rules in existing text).

```text
- İş iletişim araçlarının (kurumsal e-posta, mesajlaşma, toplantı kayıtları) denetimi istenirse bunu çalışanın açık rızasına dayandırma ve "İşveren tüm yazışmaları denetleyebilir" gibi genel bir yetki yazma. Denetimin amacı, kapsamı (trafik kaydı mı içerik mi), içeriğe hangi hâllerde erişileceği ve saklama süresi ayrı bir KVKK aydınlatmasında açıklanır; bunu missing'e yaz.
```

No number is printed; this is a model instruction. Gate: `npx tsc --noEmit` → `npm run lint`.

### F9 — Employment `final_provisions`: "işçiye" (düşük)

See `_oneriler/employment.tr.md` → `## final_provisions`. Existing-article edit.

### F10 — NDA `term`: statutory protection after the period (düşük)

See `_oneriler/nda.tr.md` → `## term`. Existing-article edit. No statute is cited: the trade-secret provisions were not verified in this run.

### F11 — Rental deposit amount not checked (düşük)

**Finding.** `deposit` correctly says the deposit "üç aylık kira bedelini aşamaz" (TBK 342/1, `verified 2026-10-14`). But `depositAmount` is accepted at any value, so a user who types six months' rent prints a document that contradicts itself. The demo sample (24 500 / 49 000) is within the cap.

**Proposed update:** a form-side, non-blocking warning when `depositAmount > 3 × rentAmount`. The visible text goes in `messages/tr.json`, e.g. "Konut ve çatılı işyeri kiralarında güvence üç aylık kira bedelini aşamaz." Code change; no migration; not contract text.

### F12 — `kinds.notarized` omits general-assembly approval (düşük)

**Finding.** The same copy serves `vehicle_sale` and `limited_share_transfer`. For the latter, TTK 595/2 (`verified 2026-10-14`) adds "Devir bu onayla geçerli olur" (general-assembly approval, unless the articles say otherwise). `TYPE_RULES_TR.limited_share_transfer` already says it.

**Proposed update** (copy edit, conditional wording so one string still fits both codes) — append to `kinds.notarized`:
```text
Limited şirket pay devrinde ayrıca, şirket sözleşmesinde aksi öngörülmedikçe ortaklar genel kurulunun onayı gerekir.
```

### F13 — Dead option label (düşük, housekeeping)

`dashboard.templates.items.rental.fields.paymentMethod.options.cash` ("elden ödeme") is still in `messages/tr.json`, but no template offers `cash` any more (v2 offers `bank` / `ptt`). It cannot render. Delete it with the next messages edit so that nobody re-adds the option; `contractDraftingRules('rental')` says not to offer cash payment as the standard option.

### Checked and found sound (no finding)

- **Rental:**
  - `rent` matches TBK 344/1–4;
  - `deposit` matches TBK 342/1–3;
  - `term` matches TBK 347/1 and 348;
  - `payment` matches TBK 346 (no late-payment penalty, no acceleration);
  - `obligations` matches TBK 322/2 and 323;
  - `termination` matches TBK 315/2 (30 days, counted from the day after) and 334;
  - `utilities` is a permissible allocation under TBK 341.
- **Employment:**
  - `start_date` matches İş K. 15;
  - `salary` matches İş K. 32 ("en geç ayda bir") and 37 (pay slip);
  - `working_hours` matches İş K. 41 and 63;
  - `workplace` matches İş K. 22, apart from F5;
  - `leave` matches İş K. 53;
  - `confidentiality` matches TBK 396/4;
  - `termination` matches İş K. 17.
- **NDA:** no penalty invented (TBK 179–182 left to the parties); KVKK sentence in `obligations` is correct.
- **Service:**
  - `liability` matches TBK 115/1, 115/3 and FSEK 52;
  - `termination` matches TBK 484 and 512 (substance only);
  - `scope` states the TBK 393 classification rule.
- **No venue clause anywhere.**
  - HMK 17, İş Mah. K. 6/5 and HMK 12 were verified.
  - The template comment limits HMK 12 to "taşınmaza ilişkin ayni hak davaları", which matches the text.
  - The rental template's no-venue rule rests on HMK 17, not on HMK 12, which does not name lease claims.
- **No-guarantee wording** is consistent in all five places:
  - `prompts.ts` RULES;
  - `draft-tool.ts` rule 5;
  - `suggest-tool.ts` (two prompts);
  - both tool descriptions;
  - `document.disclaimer`: "Bu belge bir sözleşme taslağıdır; hukuki görüş veya geçerlilik garantisi değildir."
- **`CORE_RULES_TR` and `JURISDICTION_TR`:** no legal claim to correct.
- **`contract-rules.ts` (COMMON, rental, employment, service, NDA):** consistent with every row verified today. The rental line "Ayrı ve sonradan verilen tahliye taahhüdünü kira metniyle otomatik kurma" matches TBK 352/1 ("kiralananın teslim edilmesinden sonra").

---

## 4. Statute verification result

- **`repo-asserted` → `verified 2026-10-14`**, from the mevzuat.gov.tr consolidated text, verbatim:
  - TBK 583, TBK 584;
  - TTK 595;
  - HMK 12, HMK 17;
  - İş Mah. K. 6;
  - TBK 339 ff.;
  - TBK 352;
  - KVKK 5/2-(ç).
- **`secondary-sourced` → `verified 2026-10-14`:** Noterlik K. 60/3 and 89.
  - 60/3 (as amended by 7413): notaries make "Taşınmaz satış vaadi sözleşmesi".
  - 89 sits under "Düzenleme şeklinde yapılması zorunlu işlemler" and lists "gayrimenkul satış va'di".
  - Neither article names land-registry offices for the promise. Whether another statute lets them make it was not established, so guide wording that says "uygulamada" stays as it is.
  - 6502 SK 16 and VUK 253 / TTK 82 also moved from secondary to verified.
- **Re-read and upgraded to the consolidated source** (no substantive difference from the earlier readings):
  - TBK 12, 179, 180, 182, 237, 342, 344, 347, 393, 470, 502, 146;
  - TMK 705; FSEK 52; TTK 22; HMK 200;
  - İş K. 8/1–3, 11/1, 15;
  - 2918 SK 20/d (7574 in 2026 touched only (a) and added (f));
  - KVKK 4/2-(d), 5/2-(e),(f), 7, 10/1, 11/1-(e), 13;
  - 6502 SK 48;
  - MSY 5, 15, 20.
- **MSY letters are now confirmed:** 15/1-(ğ) and (h); 5/1-(h).
  - Danıştay 10. Daire 6/5/2026 (E.2022/5534, K.2026/2753) annulled 15/1-(ı), (j), (k).
  - (i) was repealed in 2025.
  - The register previously said "cite without the letter"; a letter may now be printed.
- **New rows, all `verified 2026-10-14`:**
  - TBK 14–15, 115, 315, 322, 323, 334, 341, 343, 346, 348, 396, 484, 512;
  - İş K. 14/4–6, 17, 22, 32, 37, 41, 53, 63;
  - TMK 706;
  - **Noterlik K. 61/A**;
  - TTK 12.
- **Left as they were** (not readable verbatim this run):
  - the VERBİS exemption decisions;
  - Aydınlatma Tebliği 5/1-(f) and the "address" reading of KVKK 10 (the Tebliğ was not read);
  - Silme Yönetmeliği and Başvuru Tebliği (verified 2026-10-13 via kvkk.gov.tr; no mevzuat.gov.tr address);
  - KVKK Board decision 2026/347 (verified in substance 2026-10-13);
  - all third-party-terms rows.
- **Snapshots:** `npm run check:statutes -- --skip-gazette --update-snapshots` wrote `docs/legal/statute-snapshots.json` for 13 sources and 66 articles. A re-run without the flag reported "66 aynı, 0 değişmiş, 0 anlık görüntüsüz, 0 ayrıştırılamadı, 0 kaynak erişilemedi", result "temiz", **exit 0**.

---

## 5. Historical proposals (2026-09-18) — triage

The `.en.md` files are **historical only**: there is no English template since edac96f, and they are not triaged. The `.tr.md` files now carry only the open proposals; the earlier text is in git history (HEAD before this run).

| # | File → key | Decision | Reason |
| --- | --- | --- | --- |
| 1 | rental → `subject` | **still valid** → F6 | The template still refers to an unrecorded "kullanım amacı" and does not record konut vs çatılı işyeri |
| 2 | rental → `rent` | addressed 2026-10-06 | `rent` now states the TBK 344 renewal ceiling, the no-automatic-increase rule and the five-year judicial determination; the cross-reference to `increase` is moot |
| 3 | rental → `deposit` | addressed 2026-10-06 | Text matches TBK 342/1–3 verbatim in substance; the residual form-side cap check → F11 |
| 4 | rental → `term` | addressed 2026-10-06 | Text matches TBK 347/1 and 348 |
| 5 | rental → `increase` (new key) | addressed 2026-10-06 inside `rent`; new key **rejected** | Content now in `rent`; a separate key would duplicate it and need a migration for nothing |
| 6 | rental → `payment` | addressed 2026-10-06 | `cash` removed (bank/PTT only), TBK 346 sentence present; no account reference left, so the IBAN field is not needed (dead key → F13) |
| 7 | employment → `start_date` | addressed 2026-10-06 | No automatic probation; İş K. 15 stated correctly. The proposed fields (`probationMonths`, `employmentDuration`) → P6 |
| 8 | employment → `salary` | addressed 2026-10-06 | Minimum-wage sentence, "en geç ayda bir" (İş K. 32) and pay slip present; the payment-day field is **rejected** as unnecessary (the statute sets the maximum period) |
| 9 | employment → `working_hours` | addressed 2026-10-06; proposed wording **rejected** | The proposal's blanket "fazla çalışma yapılmasına muvafakat eder" would make a one-time contractual consent look like the consent İş K. 41 requires. The shipped neutral "kanunen gerekli onay alınır" is better |
| 10 | employment → `leave` | addressed 2026-10-06 | Total-days reading and `bodyWhenEmpty` shipped (İş K. 53) |
| 11 | employment → `workplace` | addressed 2026-10-06 (İş K. 22); same-province transfer power **rejected** | A mobility clause is a business choice, and `contractDraftingRules` forbids an unconditional transfer power. New remote-work gap → F5 |
| 12 | nda → `confidential_information` | addressed 2026-10-06 | Empty scope has a complete alternative clause; the KVKK limit sentence is in `obligations` |
| 13 | nda → `remedies` (penalty) | **rejected as written** | It said the penalty does not bar a claim for excess loss without TBK 180/2's fault condition, and said nothing on TBK 179/1 cumulation. An optional, correctly worded penalty is P7 |
| 14 | nda → `return_destruction` (new key) | addressed 2026-10-06 inside `remedies`; new key **rejected** | Return/deletion, legal-retention and backup exceptions now in `remedies` |
| 15 | nda → `term` | **still valid**, reworded → F10 | No statutory citation (not verified) |
| 16 | nda → `mutual` (new key) | **still valid** → P4 (ürün kararı) | New key + migration + field + render change |
| 17 | service → `independence` (new key) | addressed 2026-10-06 inside `scope`; new key **rejected** | `scope` states that the relation's nature follows the facts and that mandatory labour law applies if dependent (TBK 393) |
| 18 | service → `payment` | **still valid**, narrowed → F7 | The VAT and per-month/total ambiguity remain; the invoice/withholding and 15-day suspension parts are **rejected** (tax mechanics; invented terms) |
| 19 | service → `term` | addressed 2026-10-06 | `bodyWhenEmpty` gives the indefinite-term version |
| 20 | service → `term_end` (new key) | addressed 2026-10-06 (via `bodyWhenEmpty`); new key **rejected** | Not needed |
| 21 | service → `intellectual_property` (new key) | **still valid**, rewritten → P5 (ürün kararı) | `liability` states the FSEK 52 rule but the template offers no way to make the transfer; the rights list now comes from the user (FSEK 14–17, 21–25, 48 not verified) |
| 22 | service → `confidentiality` (new key) | addressed 2026-10-06 inside `liability`; new key **rejected** | Third paragraph of `liability` |
| 23 | service → `liability` | addressed 2026-10-06; default cap **rejected** | The shipped text sets no cap by default and carves out intent, gross fault and non-limitable liability (TBK 115). The proposal's default "toplam bedelle sınırlı" cap is an invented term |

Totals:
- **addressed: 17**. For #5, #14, #17, #20 and #22 the proposed new key is rejected; for #8, #9, #11 and #23 part of the proposal is rejected.
- **still valid: 5** — #1 → F6, #15 → F10, #16 → P4, #18 → F7, #21 → P5.
- **rejected: 1** — #13.

The seven new keys the old notebook listed as "needing a migration" are cut to **two** (`nda.mutual`, `service.intellectual_property`). The other five are no longer needed.

---

## 6. Watch triage — Resmî Gazete 05–13.10.2026 (first `watch` run)

The command was `check:statutes -- --skip-articles --since 2026-10-05 --until 2026-10-13`: 9 issues scanned (main and mükerrer), 3 HITs, 0 REVIEW, 0 unreachable, exit 2. All three items were opened and read.

| Date / item | Title | Relevant? | One-line reason |
| --- | --- | --- | --- |
| 08.10.2026 (33394) item 6 | KVKK Kurulu ilke kararı **2026/2035** (16/09/2026): employer monitoring of corporate e-mail and work communication channels | **Relevant** (aydınlatma + açık rıza) → F8 (`orta`) | Says generic "işveren denetleyebilir" notices are not aydınlatma and explicit consent should not be the primary basis. Nothing shipped breaches it; the AI employment rule needs one line. No effect on the operator's own processing: SözleşmeAI does not monitor employees, and the decision does not touch the 2026-10-13 privacy/retention texts |
| 10.10.2026 (33396) item 19 | TTK m.376 Tebliğ amendment | Irrelevant | Only moves the transitional date in geçici m.1 from 1/1/2027 to 1/1/2028 (capital-loss rules for companies). Watched TTK articles (12, 22, 82, 595) untouched |
| 11.10.2026 (33397) item 4 | VUK Genel Tebliği No. 596 | Irrelevant | Implements VUK 107/A (electronic notification system, as amended by 7587). VUK 253 (retention) untouched; nothing printed rests on it |

Two observations from the consolidated texts:
- **Law 7587 (24.06.2026)** also amended 2918 SK art. 20(a); the watched sub-paragraph (d) is untouched.
- **Danıştay's 6/5/2026 annulment** of MSY 15/1-(ı),(j),(k) predates the watch window. No surface relies on those items.

---

## 7. `watchlist.json` changes

These are added, because shipped text or the proposals rely on them:
- `tbk`: **322, 341, 343, 348** — rental `obligations`, `utilities`, the `special_terms` rationale, and `term`'s "yazılı fesih bildirimi";
- `is-k`: **14, 32, 37, 63** — employment `workplace` remote work, `salary` (twice), and `working_hours`'s "kanuni üst sınır olan kırk beş saat";
- `noterlik`: **61/A** — the basis of F2. `usedBy` was updated to name `formRequirement.*.official_deed`.

Nothing was removed: every listed article is relied on by shipped text or a recorded rationale, and every MevzuatNo/Tertip resolved to the expected title. TBK 14–15 were verified but **not** added, since they are rationale only and nothing printed rests on them. Snapshots were seeded after these additions (66 articles).

---

## 8. Product decisions (ürün kararı)

**P1 — Form-bound codes on the AI path.** `/draft` produces full text for `real_estate_sale`, `vehicle_sale`, `surety` and `limited_share_transfer`. It has no form gate (only `pdf` and `turn` read `form_requirement`), and `contract-rules.ts` has no rules for these codes.

The 2026-09-28 discrepancy with `/llms.txt` is now **resolved**: its "Ne YAPMAZ" list says only that the product does not replace "tapu, noter" transactions, which is true. `docs/legal/README.md` still says "not to produce that contract".

The legal position differs by code:
- a typed surety contract becomes valid if the surety handwrites the TBK 583 parts;
- a typed limited-share transfer becomes valid with notarised signatures (TTK 595/1 "onanır") plus approval;
- a vehicle sale or immovable sale is made by the notary or land registry on its own instrument, so the printed text is preparation at most.

Options:
- (a) Refuse `/draft` for all four and keep the warnings.
- (b) **Per code** — draft `surety` and `limited_share_transfer` with BY_TYPE rules (handwriting slots, spousal-consent exceptions, approval); refuse or produce a labelled "hazırlık notu" for `vehicle_sale` and `real_estate_sale`.
- (c) Keep as is, and correct the README sentence to "no template; warns; the AI path may draft preparatory text".

Recommendation: (b), or (c) as the minimum.

**P2 — Satış vaadi.** Noterlik K. 60/3 and 89 are now verified.

Options:
- (a) A new code `real_estate_sale_promise` with `form_requirement = notarized`. Needs a migration and CHECK change, a `REGISTRY` entry, `CONTRACT_TYPE_CODES`, and copy.
- (b) Copy only: the `TYPE_RULES_TR` text in F2 already names the promise. Optionally append to `kinds.official_deed`: "Taşınmaz satış vaadi de resmî şekilde, noterde düzenleme şeklinde yapılmadıkça geçerli olmaz (TBK m.237/2)."

Recommendation: (b) now.

**P3 — `property_type` branching.** `getFields(code)` is still `code ? REGISTRY[code] : UNTYPED`. Options:
- (a) Branch the rental field list for non-TBK-339 leases.
- (b) Correct the comment that calls it the branching example; `contractDraftingRules('rental')` already tells the model to separate the categories.

**P4 — NDA `mutual`.** New article plus a `section_keys` migration, a field, and a render change for value-based omission. Proposal: `_oneriler/nda.tr.md`.

**P5 — Service `intellectual_property`, and a `special_terms` article for `service`.** Both are new articles with a `section_keys` migration. Proposal: `_oneriler/service.tr.md`. FSEK 48 must be verified before shipping.

**P6 — Employment fixed-term / probation fields.** The template always prints an indefinite contract without probation, which is correct but narrow. Adding them means fields plus `start_date` text, and possibly `omitWhenEmpty` on a new key (then a migration).

**P7 — Optional NDA penalty.** A field plus correct TBK 179/180/182 wording. A new key means a migration; otherwise a render change.

---

## 9. What applies without the owner deciding anything new

In order:
1. Paste the F1–F3 texts into `messages/tr.json`, plus F4, F12 and F13 in the same edit. Then run `npm run check:i18n` → `rm tsconfig.tsbuildinfo` → `npx tsc --noEmit`.
2. Paste the F2 `TYPE_RULES_TR.real_estate_sale` line and the F8 line, then run `npx tsc --noEmit` → `npm run lint`.
3. Apply the F5, F9 and F10 article texts (`/lawyer clause …`), then run `npm run check:templates` → `npx tsc --noEmit` → `npm run export:templates`. F6 and F7 also need field labels in `messages/tr.json`.
4. Deploy per `docs/deploy-vercel.md`.

None of these needs a migration.
