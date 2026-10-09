# Four-template revision — 2026-10-06

Scope: the application's Turkish rental, employment, independent-service and NDA
templates, their landing-page examples, and instructions used for AI drafting,
editing and clause suggestions. The owner explicitly requested implementation for
all four types. Existing saved contracts are snapshots and are not rewritten.
This is a targeted clause review, not certification of every possible transaction.

## Sources actually read

Official primary sources were used. The consolidated mevzuat.gov.tr PDFs timed out
or were inaccessible. TBMM original enactments were therefore read together with
the relevant amendment text; they must not be described as fully consolidated
2026 editions. No proposed bill was treated as enacted law.

| Source | Checked provisions / use |
| --- | --- |
| [TBMM: Law 6098](https://cdn.tbmm.gov.tr/KKBSPublicFile/D23/Y2/T1/KanunMetni/a657b33d-109c-473d-9266-5aa48d603ab2.html) | 115 liability exclusions; 315 default notice; 323 assignment; 334 ordinary wear; 339 scope; 342 security; 346 late-payment penalties; 347 expiry/extension; 396 confidentiality; 484 works termination; 512 mandate termination |
| [TBMM: Law 7161, article 56](https://cdn.tbmm.gov.tr/KKBSPublicFile/D27/Y2/T2/KanunMetni/a9add2a3-942f-4aa1-b2d9-1dcbb70f6dc9.html) | Amendment replacing PPI with twelve-month average CPI in TBK 344; foreign-currency-law reservation |
| [GIB: Income Tax General Communiqué 328](https://gib.gov.tr/mevzuat/kanun/433/teblig/6661) | Residential/workplace rent payment documentation through banks/PTT; published 17 October 2024 |
| [TBMM: Law 4857](https://cdn.tbmm.gov.tr/KKBSPublicFile/D22/Y1/T1/KanunMetni/359dee72-3cd1-4131-8597-48c58658e326.html) | 15 agreed probation; 17–21 notice/job protection; 22 substantial changes; 41 overtime; 53 leave. Fixed current wage, interest and leave numbers were deliberately avoided in templates. |
| [TBMM: Law 7578, articles 15–16](https://cdn.tbmm.gov.tr/KKBSPublicFile/D28/Y4/KanunMetni/9bf93173-7648-4771-ab36-0e45666c423d.htm) | 2026 changes to maternity and paternity leave illustrate why original 4857 alone must not be represented as the current consolidated law; templates preserve applicable statutory leave without hardcoding these durations |
| [Ministry of Labour: 2026 penalty table](https://www.csgb.gov.tr/Media/2hmjzbq2/4857-sayili-is-kanunu-2026-yili-idari-para-cezalari.pdf) | Current official reference to article 41 overtime payment, employee consent and time-off obligations |
| [KVKK: Law 6698, official English translation including 2024 amendments](https://www.kvkk.gov.tr/Icerik/6649/Personal-Data-Protection-Law) | 4–7 processing/storage conditions, 9 international transfers, 10 information duties, 12 security; Turkish original controls |
| [KVKK: 2024 amendment announcement](https://www.kvkk.gov.tr/Icerik/7834/6698-Sayili-Kisisel-Verilerin-Korunmasi-Kanununda-Yapilan-Degisiklikler-Hakkinda-Kamuoyu-Duyurusu) | Confirms that outdated pre-2024 transfer rules cannot be assumed |
| [Ministry of Justice / UYAP: judgment 1072169700](https://mevzuat.adalet.gov.tr/ictihat/1072169700) | Primary judicial application of FSEK 52: written agreement and separately identified economic rights; paying a fee does not establish a broader transfer |

## Implemented corrections

- Rental: protected bank security and three-month cap; correct tenant expiry
  notice and landlord restriction; CPI ceiling distinguished from an agreed
  automatic increase; bank/PTT payment options; lawful default notice; ordinary
  wear and workplace assignment protection. Increase remains under the existing
  `rent` section rather than adding a database section key.
- Employment: no automatic probation; gross wage/minimum-wage protection;
  overtime/time-off distinction; written acceptance of substantial changes;
  total annual leave distinguished from additional leave; conditional job
  protection and proportionate confidentiality.
- Service: independent-service scope clarified; no invented fifteen-day payment
  deadline or unconditional thirty-day exit; no automatic fee-based liability
  cap; works/mandate accounting preserved; written, individually specified IP
  rights and confidentiality/data handling added within existing sections.
- NDA: permitted-purpose use clarified; lawful prior knowledge and compelled
  disclosure exceptions; proportional security, incident notification,
  return/deletion and limited legal-retention clauses; no blanket data consent
  or invented contractual penalty.
- Empty optional end date, annual leave and NDA scope now choose a complete
  alternative clause through `bodyWhenEmpty`. Preview and server rendering share
  the same implementation. The export and template checker include both branches.
- Shared AI rules cover drafting, editing and suggestions. Interview instructions
  no longer encourage unconditional liability caps or automatic probation.
  Model instructions are safeguards, not proof of model compliance.

All four template versions are now 2. Article keys, ordering, signature roles and
the existing document disclaimer remain compatible; no database migration is needed.
Historical `_oneriler` files remain proposals, not the current source of truth.

## Verification and limits

Run `check:templates`, `check:i18n`, ESLint, production build and the local
Playwright template/guided-flow/demo tests. Regression coverage exercises the
filled/empty optional clauses, missing required facts, payment choices and demo
security/termination protections. Test results are recorded in `log.md`.

There is no authenticated live LLM generation check in this run. This change does
not add a deterministic legal validator for every amount, employment arrangement,
tax issue or foreign-currency restriction. Users can still enter inconsistent or
unlawful conditions; AI rules instruct clarification rather than silently rewriting
them. Specific transactions, consumer arrangements, special employment regimes,
tax details and unusual property uses require facts beyond these general templates.
