# Legal run log

Newest first.

## 2026-12-30 — `legal.privacy.articles.contact.p2`: compulsory application contents

**Scope.** One sentence, authorised by the owner, on `fix/privacy-application-contents`. The caller edits `messages/tr.json`. Checked against the Başvuru Tebliği 5–6 snapshots of the same day; nothing refetched. Gates before the edit: `check:templates` and `check:i18n` green.

**Verdict.** The proposed list matches 5/2 (a)–(d) in full. One change: it opened with "Başvurunuzda", but `contact.p1` directs questions and other requests to the same section, so it could be read as asking everyone for a T.C. kimlik no. It now opens "6698 sayılı Kanun'un 11. maddesi kapsamındaki başvurunuzda" (the scope of Tebliğ 5/1; same wording as `rights.p1`).

**Final text.** "6698 sayılı Kanun'un 11. maddesi kapsamındaki başvurunuzda adınızın ve soyadınızın, T.C. kimlik numaranızın (yabancılar için uyruğunuzun ve pasaport numaranızın veya varsa kimlik numaranızın), tebligata esas yerleşim yeri veya iş yeri adresinizin, varsa bildirime esas e-posta adresiniz ile telefon ve faks numaranızın ve talep konusunun bulunması zorunludur. Yazılı başvurularda imzanız da gerekir."

**Open, not edited.**
- **düşük:** `collection.p2` says "elektronik ortamda" only, but a written application arrives on paper. The owner has to say how paper applications are kept.
- **düşük:** general support messages have no named purpose or legal basis in `purposes.*`, and support e-mails sent outside the contact form have no data category.
- **düşük:** `docs/account-closure.md` step 7 omits the reply contents required by Tebliğ 6/4, and no step covers an application that lacks 5/2 items.

**Follow-up, same day: `dataCategories.i10` and `collection.p1`.** Both additions were approved by the owner; the caller edits `messages/tr.json` and `documents.ts`.
- `i10` accepted unchanged: "Başvuru bilgileri: kişisel verilerinize ilişkin bir başvuru yaptığınızda başvurunuzda yer alan kimlik ve iletişim bilgileri, talep konusu ve verilen yanıt."
- `collection.p1` shipped with the owner-approved wording: "Veriler iki yolla toplanır: doğrudan sizin tarafınızdan kayıt formu, hesap ekranları, sözleşme hazırlama ekranı, iletişim formu ve e-posta üzerinden iletilen bilgiler; bir de Hizmet'i kullanmanız sırasında otomatik olarak oluşan çerezler ve sunucu kayıtları." **Open (orta), proposed and not applied:** its closed list ("iki yolla") left out written applications (`contact.p2`), records received from Lemon Squeezy (`i9`) and usage records (`i5`). Proposed: "Veriler üç yolla toplanır: doğrudan sizin tarafınızdan kayıt formu, hesap ekranları, sözleşme hazırlama ekranı, iletişim formu, e-posta veya yazılı başvuru yoluyla iletilen bilgiler; Hizmet'i kullanmanız sırasında otomatik olarak oluşan çerezler, sunucu kayıtları ile işlem ve kullanım kayıtları; ödeme ve aboneliklere ilişkin olarak Lemon Squeezy'den alınan kayıtlar."

**Effective date.** Stays 30 Aralık 2026 if published today; otherwise it moves to the publication date (`changes.p1`).

## 2026-12-30 — `watch` catch-up, 2026-10-14 → 2026-12-30: nothing relevant

**Scope.** `npm run check:statutes -- --json --since 2026-10-14` on `legal/watch-2026-12-30`. Exit 2: 79 issues, 15 HIT, 48 REVIEW, 0 unreachable. All 96 watched articles are unchanged. Only this log and `state.json` were edited.

**Gates.** `check:templates` green (4), `check:i18n` green (1423).

**Result.** 63 items: 0 relevant, 63 irrelevant, 0 unreadable. No proposal file, no `changed` mark in `statutes.md`, no snapshot moved.

**How the items were read.** 14 are HTML. The 48 REVIEW items and item 1 are PDFs, nearly all scans, so their text comes from local OCR (Windows, Turkish). For court decisions the subject and the operative part were read, not every page of reasoning. Check the PDF before quoting any of them.

**In force on 1 January 2027, checked against shipped text.** Searched: `messages/tr.json`, `src/lib` (templates, prompts, landing samples), `src/app`.
- **6502 art. 68** ([RG 25.12.2026/33471](https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-8.htm)): "2027 yılı için yapılacak başvurularda değeri 237.000 (iki yüz otuz yedi bin) Türk Lirasının altında bulunan uyuşmazlıklarda, İl veya İlçe Tüketici Hakem Heyetleri görevlidir." Both sentences that mention the committees (Terms and `/refunds`) say "parasal sınırlar" with no figure, so they stay correct. Keep the figure out.
- **6502 art. 77, 6563 art. 12 and TTK fines; HMK tariffs:** none is printed anywhere.
- **Minimum wage** ([RG 25.12.2026/33471](https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-6-1.pdf), not flagged by the script): 1.432,20 TL a day, i.e. 42.966 TL for 30 days. The landing employment sample (68.000 TL gross) and the form placeholder (90.000) are above it.

**Also opened, not flagged by the script.** All irrelevant.
- [Off-premises contracts limit](https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-10.htm), 400 TL: the product sells at a distance.
- [Vehicle sale and registration regulation](https://www.resmigazete.gov.tr/eskiler/2026/12/20261211-9.htm): plate dimensions; notary form untouched.
- [Motor-vehicle trade regulation](https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-4.htm): transitional dates.
- [2027 mediation fee tariff](https://www.resmigazete.gov.tr/eskiler/2026/12/20261229-4.htm): no fee is printed.
- Laws 7596, 7598 and 7599: searched for the main watched law numbers; no amendment to them found.

**Live defect, known since 2026-12-11, not from this range.** The Gmail code is on `main`, which deploys automatically, and `src/` on `main` mentions Resend only in comments. The live `/tr/privacy` still names Resend as the e-mail processor (checked today). The fix is `Hazır Şablonlar/_oneriler/2026-12-11-eposta-saglayici-google.md`; it waits for the owner's choice of retention period for Sent copies. Production's mail settings were not checked. **Resolved later the same day:** the copy went live with PR #13.

**Script gap.** The minimum-wage decision matches no keyword. Adding "asgari ücret" to `watchlist.json` would catch it, along with unrelated fee tariffs. Not changed here.

| # | Date | Item | Kind | Why irrelevant |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-16 | [20261016-1.pdf](https://www.resmigazete.gov.tr/eskiler/2026/10/20261016-1.pdf) | HIT | TBMM elects two KVKK Board members (Karar 1513). Not a Board decision. |
| 2 | 2026-10-27 | [20261027-2.htm](https://www.resmigazete.gov.tr/eskiler/2026/10/20261027-2.htm) | HIT | Tourism-rental permit: 30 days to complete missing documents (Yön. 12/4). No rule on the TBK rental contract the product prints. |
| 3 | 2026-11-10 | [20261110-6.htm](https://www.resmigazete.gov.tr/eskiler/2026/11/20261110-6.htm) | HIT | Yearly disclosure of tax debtors (VUK 5). VUK 253 untouched. |
| 4 | 2026-11-12 | [20261112-3.htm](https://www.resmigazete.gov.tr/eskiler/2026/11/20261112-3.htm) | HIT | Distance insurance contracts only. MSY untouched. |
| 5 | 2026-11-24 | [20261124-2.htm](https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-2.htm) | HIT | e-Belge rules for new-generation cash registers, from 1/1/2027. VUK 253 retention untouched. |
| 6 | 2026-11-24 | [20261124-3.htm](https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-3.htm) | HIT | 2026 revaluation rate, 27.83%. No shipped text prints it. |
| 7 | 2026-12-10 | [20261210-11.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261210-11.htm) | HIT | 2027 fines under TTK 33, 38, 51, 562. Watched TTK 12, 22, 82, 595 untouched; no fine is printed. |
| 8 | 2026-12-16 | [20261216-5.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261216-5.htm) | HIT | Paper printout of e-Belge from cash registers. |
| 9 | 2026-12-16 | [20261216-6.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261216-6.htm) | HIT | Cash-register registration lists and service rules. |
| 10 | 2026-12-16 | [20261216-7.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261216-7.htm) | HIT | 2027 fines under 6563 art. 12. No fine is printed. |
| 11 | 2026-12-18 | [20261218-9.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261218-9.htm) | HIT | TCMB method for setting bank fee caps. Financial consumers only. |
| 12 | 2026-12-25 | [20261225-8.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-8.htm) | HIT | Arbitration-committee limit is 237.000 TL for 2027. Art. 68 is not watched, and Terms and /refunds say only "parasal sınırlar". See below. |
| 13 | 2026-12-25 | [20261225-9.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-9.htm) | HIT | 2027 fines under 6502 art. 77. No fine is printed. |
| 14 | 2026-12-26 | [20261226-7.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261226-7.htm) | HIT | HMK 120 advance on costs. HMK 12, 17, 200 untouched. |
| 15 | 2026-12-26 | [20261226-8.htm](https://www.resmigazete.gov.tr/eskiler/2026/12/20261226-8.htm) | HIT | HMK 265 witness fees. HMK 12, 17, 200 untouched. |
| 16 | 2026-10-22 | [20261022-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/10/20261022-6.pdf) | REVIEW | AYM: transfer of contracted health staff (KHK 663 art. 45/A). Rejected. |
| 17 | 2026-10-23 | [20261023-9.pdf](https://www.resmigazete.gov.tr/eskiler/2026/10/20261023-9.pdf) | REVIEW | 4. HD: a dispute over an insurer's SİSBİS record belongs to the consumer court (6502 art. 73). Watched 73/A untouched. |
| 18 | 2026-11-06 | [20261106-4.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261106-4.pdf) | REVIEW | AYM: TMK 734/2 (pre-emption price deposit) annulled, effective nine months after publication. Watched TMK 705 and 706 untouched. |
| 19 | 2026-11-17 | [20261117-3.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261117-3.pdf) | REVIEW | AYM: Umumi Hıfzıssıhha K. 128 annulled. |
| 20 | 2026-11-21 | [20261121-8.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261121-8.pdf) | REVIEW | 4. D.: eviction from Vakıflar housing let by tender (2886 art. 75). Public-tender leases, not the printed rental type. |
| 21 | 2026-11-24 | [20261124-5.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-5.pdf) | REVIEW | 4. D.: demolition of unpermitted building work (İmar K. 32). |
| 22 | 2026-11-26 | [20261126-5.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261126-5.pdf) | REVIEW | AYM: spectator ban, 6222 art. 18/3 and 18/8. Annulled. |
| 23 | 2026-11-26 | [20261126-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261126-6.pdf) | REVIEW | AYM: civil servants' on-call pay (657 ek 33). Annulled in part. |
| 24 | 2026-11-26 | [20261126-12.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261126-12.pdf) | REVIEW | 2. HD: divorce, law applicable to dual nationals (MÖHUK 4; watched art. is 26). 3. HD: an eviction suit for housing need is in time when notice was served under TBK 353. It restates the yearly renewal under TBK 347; no new rule. |
| 25 | 2026-11-27 | [20261127-1.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261127-1.pdf) | REVIEW | HSK elects five Yargıtay members. |
| 26 | 2026-11-27 | [20261127-23.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261127-23.pdf) | REVIEW | AYM: disciplinary powers of the valuers' union (6362 arts. 75, 76). Annulled. |
| 27 | 2026-11-27 | [20261127-24.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261127-24.pdf) | REVIEW | AYM: one TOKİ post created by CBK 196. Rejected. |
| 28 | 2026-11-27 | [20261127-25.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261127-25.pdf) | REVIEW | AYM: replotting after annulled zoning works (İmar K. 18/23). Annulled. |
| 29 | 2026-11-27 | [20261127-26.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261127-26.pdf) | REVIEW | AYM: 7542 (TÜBİTAK, KOSGEB). The annulled "bilgi ve verileri" is KOSGEB's data collection (3624 ek 2), not KVKK. |
| 30 | 2026-11-28 | [20261128-22.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261128-22.pdf) | REVIEW | 9. HD: counsel's excuse and right to be heard; scope of a voluntary mediation agreement. Procedure. |
| 31 | 2026-11-30 | [20261130-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-6.pdf) | REVIEW | AYM: DSB post created by CBK 197. Rejected. |
| 32 | 2026-11-30 | [20261130-7.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-7.pdf) | REVIEW | AYM: no appeal against interim measures in konkordato (İİK 287/6). Annulled in part. |
| 33 | 2026-11-30 | [20261130-8.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-8.pdf) | REVIEW | AYM: compelled attendance of witnesses (HMK 245/1). Rejected. |
| 34 | 2026-11-30 | [20261130-9.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-9.pdf) | REVIEW | AYM: severance-pay ceiling (1475 art. 14/13). Rejected, so the ceiling stands. No shipped text mentions it. |
| 35 | 2026-11-30 | [20261130-10.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-10.pdf) | REVIEW | AYM: police training centres, admission and dismissal (3201 ek 24). Annulled. |
| 36 | 2026-11-30 | [20261130-11.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-11.pdf) | REVIEW | AYM: liability of the head of household (TMK 369). Rejected. |
| 37 | 2026-11-30 | [20261130-12.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-12.pdf) | REVIEW | AYM: content of the fast-track judgment (CMK 250). Rejected. |
| 38 | 2026-11-30 | [20261130-13.pdf](https://www.resmigazete.gov.tr/eskiler/2026/11/20261130-13.pdf) | REVIEW | AYM: termination of public procurement contracts (4735 geçici 6). Rejected. Public works only. |
| 39 | 2026-12-01 | [20261201-3.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-3.pdf) | REVIEW | AYM: inherited farmland (5403 art. 8/B). Annulled in part. |
| 40 | 2026-12-01 | [20261201-4.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-4.pdf) | REVIEW | AYM: minimum pension amount (5510 ek 19). No ruling needed. |
| 41 | 2026-12-01 | [20261201-5.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-5.pdf) | REVIEW | AYM: third party refusing to produce a document (HMK 221/3). Rejected. |
| 42 | 2026-12-01 | [20261201-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-6.pdf) | REVIEW | AYM: disaster housing entitlement (7269 geçici madde). Rejected. |
| 43 | 2026-12-01 | [20261201-7.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-7.pdf) | REVIEW | AYM: gender reassignment (TMK 40). Rejected. |
| 44 | 2026-12-01 | [20261201-8.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-8.pdf) | REVIEW | AYM: suits against general-meeting resolutions (TTK 446). Rejected. |
| 45 | 2026-12-01 | [20261201-9.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-9.pdf) | REVIEW | AYM: "disiplin" rules for police trainees (3201 ek 24). Annulled. |
| 46 | 2026-12-01 | [20261201-10.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261201-10.pdf) | REVIEW | 9. HD: ilave tediye for public work-programme staff; severance pay when a worker is dismissed for absence while in prison (İş K. 25). İş K. 25 is not watched and the template lists no grounds. |
| 47 | 2026-12-02 | [20261202-2.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261202-2.pdf) | REVIEW | AYM: expropriation without process (2942 geçici 6/11). Annulled. |
| 48 | 2026-12-02 | [20261202-3.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261202-3.pdf) | REVIEW | AYM: liability in mining royalty contracts (3213 ek 7). Rejected. |
| 49 | 2026-12-02 | [20261202-4.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261202-4.pdf) | REVIEW | AYM: TMSF claims against owners of savings-finance firms (6361 geçici 9). Annulled. |
| 50 | 2026-12-02 | [20261202-5.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261202-5.pdf) | REVIEW | AYM: guardianship on medical report (TMK 409). Rejected. |
| 51 | 2026-12-02 | [20261202-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261202-6.pdf) | REVIEW | AYM: joinder of actions (HMK 166). Rejected. |
| 52 | 2026-12-02 | [20261202-7.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261202-7.pdf) | REVIEW | AYM: 6331 ek 1 (occupational safety). Rejected for lack of jurisdiction. |
| 53 | 2026-12-03 | [20261203-32.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261203-32.pdf) | REVIEW | 9. HD: expert report and notice of suit not served; right to be heard. Procedure. |
| 54 | 2026-12-05 | [20261205-13.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261205-13.pdf) | REVIEW | 9. HD: public client's liability for a contractor's unpaid wages (İş K. 36). Not watched. |
| 55 | 2026-12-09 | [20261209-3.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261209-3.pdf) | REVIEW | 4. D.: same Vakıflar eviction as item 20, another tenant. |
| 56 | 2026-12-12 | [20261212-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261212-6.pdf) | REVIEW | 7. D.: motor-vehicle tax claimed from a company partner (6183 art. 35). |
| 57 | 2026-12-15 | [20261215-10.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261215-10.pdf) | REVIEW | 4. D.: occupation charge (ecrimisil) on Vakıflar land. |
| 58 | 2026-12-17 | [20261217-5.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261217-5.pdf) | REVIEW | AYM: crypto-asset rules in 7518 (6362 arts. 35/B, 35/C, 99). Annulled in part. |
| 59 | 2026-12-17 | [20261217-6.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261217-6.pdf) | REVIEW | AYM: land readjustment by actual use (İmar K. 18/14). Annulled in part. |
| 60 | 2026-12-17 | [20261217-7.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261217-7.pdf) | REVIEW | AYM: motor-trade operators' insurer (KTK 104). Rejected. Watched KTK 20 untouched. |
| 61 | 2026-12-18 | [20261218-13.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261218-13.pdf) | REVIEW | 9. HD: security for costs from a foreign claimant (MÖHUK 48); which side ended the employment contract. No new rule for the template. |
| 62 | 2026-12-24 | [20261224-9.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261224-9.pdf) | REVIEW | 13. D.: municipal right-of-way fee charged to Türk Telekom. |
| 63 | 2026-12-29 | [20261229-7.pdf](https://www.resmigazete.gov.tr/eskiler/2026/12/20261229-7.pdf) | REVIEW | 4. D.: time limit for damages after a gecekondu demolition. |

## 2026-12-30 — Two KVKK communiqués moved to article-level watching (narrow verification)

**Scope.** Main session on `feat/statute-watch`, owner-approved. Only `docs/legal/` edited. The Resmî Gazete range was not scanned; a separate triage run follows.

**Gates.** `check:templates` green (4), `check:i18n` green (1423).

**Verified.** Consolidated texts on mevzuat.gov.tr, compared word for word with the RG 10.03.2018/30356 originals.
- **Aydınlatma Tebliği** (`9/24454/5`): one amendment, RG 28.04.2019/30758. It replaced 3/1-(f) and (ğ) and repealed 5/1-(c). Art. 4 and the rest of art. 5 are unchanged.
- **Başvuru Tebliği** (`9/24455/5`): arts. 1–7 identical to the original; no amendment notes.

**Changed.** `watchlist.json`: `aydinlatma-teblig` 4, 5 and `basvuru-teblig` 5, 6, 7 are watched; `silme-yon` stays gazette-only. `statutes.md`: three rows re-verified, three added (Başvuru Tebliği 5/2–5, 6/2–6, 7). Snapshots written for these two sources only; full run 96 the same, exit 0.

**Shipped copy.**
- Consistent: `rights.p3`, `summary.i6` and `retention.p3` (30 days, reasoned refusal: 6/2, 6/5); registered e-mail address (5/1); `collection.p2` (5/1-(i)). No surface mentions a fee.
- **düşük:** `legal.privacy.articles.contact.p2` says identity information speeds the request up. Tebliğ 5/2 makes the listed contents compulsory, and no surface lists them. Text returned to the caller, not applied.

**Open.** `docs/legal/README.md` "Gazette-only sources" still names all three; only Silme Yönetmeliği is left (outside this run's files).

## 2026-12-11 — E-mail provider Resend → Google: Privacy copy (narrow question)

**Scope.** Main session on `feat/email-google`. The owner decided on 2026-12-11 that app mail goes through the Gmail API (a service account acting as `destek@`, `gmail.send`) and auth mail through Supabase → Gmail SMTP. Every sent message is kept in `destek@` Sent. Proposal only: `Hazır Şablonlar/_oneriler/2026-12-11-eposta-saglayici-google.md`. Nothing outside `docs/legal/` and that file was edited.

**Gates.** `check:templates` green (4). `check:i18n` green (1492). `check:statutes --only kvkk --skip-gazette` clean (6 the same), so the KVKK 4/5/7/10/11/13 rows stand.

**Findings.**
- **canlı kusur from the cutover deploy:** `processors.r6Label` / `r6Value` name Resend. The proposal is Google (Google Workspace), with the scope widened to mailbox hosting plus stored copies.
- **yüksek:** the Sent copies are a new operator-controlled store. Copies hold recipient addresses, share notes and working share links; `r7Value` (provider terms) is the wrong home for them.
  - Needs an owner-chosen period (Option B: payment and subscription notices [3 y], the rest [12 m]) in `retention.r6*`.
  - Needs sentences in `retention.r3Value`, `sharing.p4` and `retention.p3`, plus a closure-runbook step.
  - With B the other three retention surfaces need no edit.
- **düşük:** disclose `private.email_deliveries` (30 days) in `r4Value`; optionally tighten `transfers.p2`; optional transitional Resend sentence in `processors.p3`.
- `summary.i1`, `processors.p1` (conditional on Workspace DPA acceptance) and `r7Value` need no change.
- **Recommendation.** Move `legal.effectiveDate` to the deploy day and ship the text with the cutover. No `changes.p2` advance notice is required: same recipient group and purpose, and `processors.p3` is the mechanism. `PDF_CONSENT_POLICY_VERSION` is unaffected.
- **Owner notes.** `security.i1` is narrowed in practice, because the mailbox holds share links. KVKK 9 is printed in `transfers.p3` without a `statutes.md` row (avukat teyidi).

## 2026-10-17 - Owner-supplied seller city/district completed

Owner supplied Torbali / Izmir in this resume; messages/tr.json now appends the Turkish spelling to the existing address. Door/block/floor/apartment, phone and tax-office/VKN were already recorded. This is a factual identity update, with no new statutory conclusion and no clause, consent or refund change. legal.effectiveDate moves to 17 Ekim 2026 for the approved temporary Production deployment. Local i18n passes (1427 keys). Payment tests and final live configuration remain pending.

## 2026-10-17 — Seller address/phone for the subscription launch (narrow question)

**Scope.** Main session's question on `feat/subscription-launch`: the owner filled `legal.entity.address` = "Muratbey Mahallesi 3530 Sokak Yesil Vadi Evleri" and `legal.entity.phone` = "0544 108 96 76" ("olduğu gibi kullan"; no il/ilçe/kapı no.), to stay published while the subscription is on sale. Is that enough for KVKK 10, Abonelik Yön. 6/1-(a), MSY 5/1-(c) and the `subscription-started` e-mail, and must `legal.effectiveDate` move? Nothing outside `docs/legal/` edited; values not touched.

**Gates.** `check:templates` green (4), `check:i18n` green (1427). `check:statutes --only abonelik-yon|msy|kvkk --skip-gazette`: all clean.

**Verified today.** KVKK 10; Aydınlatma Tebliği 4/1, 5/1 (RG original); Abonelik Yön. 6/1-(a), 7; MSY 5/1-(b),(c),(ğ); 5490 art. 3/1-(a),(c); e-ticaret Yönetmeliği (RG 29.12.2022/32058) 4, 5/1, 35 (RG original); 6563 art. 3/1-(a). Rows in `statutes.md`.

**Findings.**
- **KVKK 10 needs no address.** Neither 10/1 nor Tebliğ 4/1 asks for one ("kimliği"). The repo's "KVKK art. 10 requires an address" was repo-asserted and is withdrawn (`statutes.md`, `state.json` open item rewritten). The address duty comes from the consumer rules.
- **REQUIRED — address is not an "açık adres".** Abonelik Yön. 6/1-(a) ("isim, unvan, açık adres, telefon") and MSY 5/1-(c) ("hızlı bir şekilde irtibat kurmasına imkan veren açık adres, telefon numarası") — neither defines the term; 5490 art. 3/1-(c) lists il, ilçe, mahalle, sokak, bina, dış/iç kapı no. as the components needed to reach an address. The given string has mahalle + sokak + site name only: no il, no ilçe, no kapı/blok/daire. Not deliverable, so not "açık". Owner must supply il, ilçe and dış kapı no. (plus blok/daire if the site has them). No value was invented.
- **REQUIRED — MSY 5/1-(b).** "adı veya unvanı, MERSİS numarası **veya vergi kimlik numarası**" is pre-contract information for the subscription and rights sales; `mersis` and `taxOffice` are both empty. (Abonelik Yön. 6/1-(a) asks MERSİS only "varsa" — not the blocker there.) Owner must supply the VKN (`taxOffice` row already exists in `ENTITY_IDENTITY`).
- **Phone sufficient** for 6/1-(a) and 5/1-(c).
- **Consequence if launched as is:** Abonelik Yön. 7 — the contract stays valid, the gap must be cured "derhal", otherwise the subscriber may terminate with no penalty. A defect, not a voidness.
- **`subscription-started` e-mail.** Carries both: `SELLER_ADDRESS` and `SELLER_PHONE` (`src/lib/email/templates.ts:156-157`, `resend-templates.ts`, seed `scripts/seed-resend-templates.mjs` details rows). Whatever is in `legal.entity` is what the durable copy contains, so it inherits the two gaps above. Not checked: that the Resend dashboard template still equals the seed.
- **`legal.effectiveDate`.** No statute requires moving it. But Terms `changes.p1` and Privacy `changes.p1` both say the date changes when the text is updated, and the künye rows are part of both pages. Moving it to the deploy day keeps those sentences true. `PDF_CONSENT_POLICY_VERSION` and `legal.refunds.lastUpdated` do not move (no consent/refund text changed; `/refunds` renders no künye).
- **Outside the question, avukat teyidi.** e-ticaret Yönetmeliği 5/1: an ETHS keeps, reachable from the home page under "iletişim", (a) trader: unvan/MERSİS/merkez adresi, esnaf: ad soyad/VKN/merkez adresi; (b) KEP, e-posta, telefon. `kep` is empty and `/contact` shows only the e-mail. (a) is drafted for traders/esnaf; how it applies to an unregistered individual is unclear. Logged as an open item, not a required change here.

## 2026-10-16 — Applied R9, Option 1 (owner's decision 2026-10-15)

**Scope.** Option 1 of `Hazır Şablonlar/_oneriler/2026-10-15-mor-ve-cayma.md` §4.3, verbatim, on branch `feat/rights-subscription`: cayma is kept for the unused rights of a purchase, and a spent right ends cayma only for itself.
- 12 values in `messages/tr.json`: `legal.refunds.articles.contractRights.p1`–`p3`, `request.p1`; `dashboard.contractScreen.pdf.purchaseInfo.i3`, `i4`, `immediateConsentLabel`, `spendConsentLabel`; `billing.rights.info.i3`, `i4`, `consentLabel`; Terms `refunds.p2` (first sentence only). No ICU argument or tag was dropped.
- Unchanged on purpose: `pricing.paymentNote*`, `legal.refunds.metaDescription` and Terms `termination.p3` still say "orantılı iade", a true description under both readings (§4.3).
- `PDF_CONSENT_POLICY_VERSION`, `legal.effectiveDate` and `legal.refunds.lastUpdated` moved together to the deploy day, 2026-10-16 (§4.5).
- `docs/billing.md` decision line rewritten ("cayma kept for unused rights"). No code or migration change: `record_rights_refund(partial)` already does this.
- Still open: the A/B reading itself (avukat teyidi), R13-c (test-mode run), R13-d and R13-f (avukat teyidi).

## 2026-10-15 — Applied R13-a and R13-b (owner's request)

**Scope.** Applied two findings of `Hazır Şablonlar/_oneriler/2026-10-15-mor-ve-cayma.md` on branch `feat/rights-subscription`. The owner asked for "14. maddenin diğer maddeleri" in `sorun.md`.
- **R13-a (§4.1).** `legal.refunds.articles.payment.p1` now reads the recommended text. The sentence importing the Lemon Squeezy Buyer Terms is gone. Requests follow the Policy, and less favourable Buyer Terms clauses do not remove statutory rights. `main` still carries the old sentence, which is inert while Production takes no payment; it is fixed when this branch ships. `PDF_CONSENT_POLICY_VERSION` and `legal.refunds.lastUpdated` already read 2026-10-15 and move to the deploy day together.
- **R13-b (§4.2).** The "hemen sona ersin + kalan günlerin iadesi" sentence is `p3` of `subscription-cancelled-tr`:
  - seed source: `scripts/resend-template-seed.json`;
  - before updating, the dashboard template was checked byte-identical to the seed output (not hand-edited);
  - it was then updated (`PATCH /templates/{alias}`) and published.
- **Not applied:** R13-c (test-mode check), R13-d / R13-f (avukat teyidi), R9 copy (owner decision pending).

**Gates.** `check:i18n` (1427), `tsc`, `tests/e2e/smoke.spec.ts` 14/14. `/tr/refunds` renders the new text.

## 2026-10-15 — R13 (Lemon Squeezy as MoR), R9 (cayma in multi-right orders), watch-list additions

**Mode and scope.** Owner-requested `/lawyer` run closing the three items left open by `2026-10-14-hak-ve-abonelik.md`. Proposal only. Branch `feat/rights-subscription`; the owner's uncommitted working-tree changes were not touched.
- Proposal: `Hazır Şablonlar/_oneriler/2026-10-15-mor-ve-cayma.md`.
- Edited: `docs/legal/watchlist.json`, `statute-snapshots.json`, `statutes.md`, this log, `state.json`.
- Not edited: templates, `messages/tr.json`, `src/**`, prompts, e-mail templates, migrations, the factual claims on /terms, /privacy, /about and /llms.txt.

**Gates.**
- `check:templates` green (4 templates).
- `check:i18n` green (1427 keys).

**Statutes verified today.** mevzuat.gov.tr consolidated texts, read verbatim (browser User-Agent).
- 6502: arts. 3, 4/2, 5/1–2, 15/1–4, 48, 52, 73/A.
  - 48/6-(d) footnote: AYM 12/2/2026 annulled "…ile 11 inci…", in force 2/3/2027 (goods only).
- MSY: arts. 2, 4–20, including 12/A and 9/3.
- Abonelik Yön.: arts. 2, 4–7, 13, 22–25.
- Ticari Reklam Yön.: arts. 7 (incl. 7/7), 13, 14, 29.
- **MÖHUK art. 26** (new source).
- Every row re-read since 2026-10-14 is unchanged.

**Lemon Squeezy documents.** Read by WebFetch, model-summarised:
- Buyer Terms;
- seller Terms §5 and §10.2;
- the MoR, refunds and API-refund docs.

**Findings.**
- **R13 (closed for the copy; lawyer for recourse).** The operator is the "sağlayıcı" under every reading: 6502 3/1-(ı), MSY 4/1-(f) and Abonelik Yön. 4/1-(ğ), limb 1, because it renders the service.
  - LS is very probably a co-sağlayıcı under limb 2: a reseller acting on the operator's account.
  - On its own documents LS is not an MSY 4/1-(i) intermediary, because it contracts in its own name, not "satıcı veya sağlayıcı adına".
  - MÖHUK 26/1, and LS's own clause, keep Turkish mandatory rules in force.
  - So the operator carries the pre-contract information and cayma duties and Abonelik Yön. 5–8 and 22–25 itself.
  - The current flow is consistent with that: the operator's subscription e-mails, requests to the operator, refunds executed through LS (partial refunds exist).
  - Residual risk `düşük`. Avukat teyidi gerekir only for LS's joint liability and recourse.
- **R13-a — `yüksek`, LIVE TEXT BUT INERT.** `/refunds` `payment.p1` ("Ödemeye ilişkin işlemlere Lemon Squeezy Buyer Terms hükümleri de uygulanır") imports these Buyer Terms clauses:
  - "There are no refunds on unused subscription periods";
  - the 48-hour notice;
  - "effect at the next payment date";
  - refunds at LS's "sole discretion";
  - a remedy "as determined by Lemon Squeezy";
  - prices changing "at any time".

  They contradict 6502 52/4–5, 15/1 and 4/2 and Abonelik Yön. 23/3, 24/1 and 25/3.
  - The same sentence is on the live `main` `/refunds` page. Production cannot take a payment (no live keys), so no consumer can have relied on it in a purchase.
  - Fix proposed in §4.1; it must ship before live keys.
- **R13-b `düşük`.** A cancellation made through LS's portal or LS support ends at the period end without the "hemen" choice (Yön. 24/1). Proposed: one sentence in the `subscription-cancelled` template. The in-app "hemen" button already exists after a cancellation.
- **R13-c / d / e (`düşük`, carried or noted).**
  - c: the hosted-checkout gap between our block and LS's pay button.
  - d: 6502 4/2 against Terms `plans.p5` (avukat teyidi, no change).
  - e: operator address, phone and VKN are still empty.
- **R9 — `düşük–orta`.** Reading A is the better reading of the text: (h) is framed per contract, and one order is one contract.
  - Reading B has a purposive argument: unused rights are restorable, cf. MSY 9/3-(a).
  - Today's copy is correct only under A. Seven strings say cayma ends for the **whole purchase**: `contractRights.p2`, `p3`, `purchaseInfo.i3`, `immediateConsentLabel`, `spendConsentLabel`, `billing.rights.info.i4` and `billing.rights.consentLabel`.
  - Under B, MSY 10/1 would extend the period for the unused rights by up to a year.
  - Copy-only fix, mechanics unchanged:
    - Option 1 (recommended): cayma kept for the unused rights. Contractual under A (15/1 "Taraflarca aksi kararlaştırılmadıkça"), statutory under B.
    - Option 2: keep the "orantılı iade" label and replace only the whole-purchase assertions.
  - Either option bumps `PDF_CONSENT_POLICY_VERSION`.

**Watch list.**
- Added:
  - `abonelik-yon` (2, 4, 5, 6, 13, 22–25);
  - `reklam-yon` (7, 13, 14, 29);
  - `mohuk` (26; `expectTitle` is the first line of the wrapped title);
  - `tkhk` + 3, 52, 73/A;
  - `msy` + 4, 6–10, 12, 12/A.
- Arts. 3, 4, 12/A, Abonelik 4 and MÖHUK 26 go beyond the 2026-10-14 §7 list. R13 rests on them.
- Order kept:
  1. `npm run check:statutes -- --only abonelik-yon,reklam-yon,tkhk,msy,mohuk --skip-gazette` → **exit 1**, only the 25 NO_SNAPSHOT entries. Existing 6502 16/48 and MSY 5/15/20 were unchanged; no CHANGED, PARSE_FAIL or UNREACHABLE.
  2. A dry run with `--update-snapshots --snapshots <scratch copy>`: all 30 texts byte-identical to those compared with the `statutes.md` rows.
  3. The same command with `--update-snapshots` → **exit 0**. Among existing entries only the `tkhk`/`msy` `fetchedAt` moved.
  4. The same command without the flag → **exit 0**, 30 unchanged.
  5. Full `npm run check:statutes -- --skip-gazette` → **exit 0**, 91 unchanged.

**Owner decisions open:** 5 (proposal §6).

## 2026-10-14 (late) — audit: contract rights (free quantity) + "Aylık Sınırsız" subscription

**Mode and scope.** Copy review, proposal only. Branch `feat/rights-subscription`.
- Proposal: `Hazır Şablonlar/_oneriler/2026-10-14-hak-ve-abonelik.md`.
- Not edited: templates, `messages/tr.json`, `documents.ts`, prompts, migrations.
- Edited: `docs/legal/statutes.md` (new rows), this log, `state.json`.
- Base: the removed pack memo (f3b129d). The owner's 2026-10-14 decisions are carried over unchanged, not re-argued.

**Gates.**
- `check:templates` green (4 templates).
- `check:i18n` green (1310 keys).

**Statutes verified today.** mevzuat.gov.tr consolidated texts, read verbatim. The server hangs on plain `curl`; it answers with a browser User-Agent.
- 6502 art. 52, 13–15, 73/A.
- **Abonelik Sözleşmeleri Yönetmeliği** (MevzuatNo 20480). Its gazette date, 24.01.2015/29246, is from search results.
- MSY 5–12, 15.
- **Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği** (MevzuatNo 20435), incl. the RG 01.07.2026/33297 amendment, in force 01.08.2026.
- Haksız Şartlar Yönetmeliği EK-1, from the original RG text.
- The research notes are confirmed: subscriptions are 6502 art. **52**, and Yön. 2/2 limits non-utility subscriptions to arts. 5, 6, 7, 8, 13, 22–25.

**Findings** (no live defect: nothing in the new model has shipped).
- **`yüksek` R1.** 6502 52/5 and Yön. 24/1, 25/3: a consumer who terminates gets the paid remainder back within 15 days of the termination taking effect, with no deduction, and the termination must be carried out within 7 days.
  - Today's in-app cancel only ends the subscription at the end of the period.
  - That is lawful as the consumer's choice, but the user must also be able to end it now with a pro-rata refund.
  - A sentence saying the current period is not refunded would contradict a mandatory provision.
- **`yüksek` R2.** Wording must be indefinite-term. Under 52/3 and Yön. 13/2, a fixed one-month term that renews itself would make every renewal charge unclaimable.
- **`yüksek` R3.** Two durable-medium duties: a copy of the subscription contract (52/2, Yön. 5/1) and notice of termination (Yön. 25/1). Proposed as two e-mails.
  - The compulsory content needs an open address **and a telephone** (Yön. 6/1-(a), MSY 5/1-(c)).
  - This extends the existing `legal.entity.address` launch blocker.
- **`orta` R4.** "Sınırsız" must sit next to its qualifier (5 new contracts / 24 h and per-contract AI limits, the same for everyone).
  - Txt.md's "öncelikli destek" and "sınırsız risk analizi" are dropped, as are free features listed as subscription features.
  - "İstediğin zaman iptal" may not be a feature bullet: Reklam Yön. EK A-9 makes presenting a statutory right as a distinguishing feature deceptive per se.
- **`orta` R5.** "İlk ay X ₺, sonra aylık Y ₺" is a two-part price, safe under m.13, only while it carries no discount wording, strike-through, percentage or end date. With any of those, m.14/1 and 14/3 require dates and a genuine previous price.
  - Lemon Squeezy's checkout discount line is the residual risk.
  - "En avantajlı": do not use.
- **`orta` R6.** Interim e-mail-only immediate termination vs an in-app signup (Yön. 23/3).
- **`orta` R7 (pre-existing).** Terms `law.p3` omits the mediation precondition (MSY 5/1-(k) as amended 2025; 6502 73/A).
- **`düşük` R9.** With a flat unit price (`unit_price_kurus`), readings A and B of MSY 15/1-(h) give the same refund amount. The pack memo's `orta` risk is gone, and so is the "confirm the amount first" refund step; refunds follow MSY 12/3–4 timing. Reading-A caveat kept: Avukat teyidi gerekir.
- **`düşük` R10.** Payment methods must be named before the order (MSY 6/2-(b)).
- **Contract-screen purchase.** Acceptable with two separate, unticked boxes: (i) confirmation of the pre-contract information; (ii) immediate performance for this contract, ending cayma for the order on payment.

**Copy proposed** for:
- `pricing.*`, `billing.*`, `dashboard.contractScreen.pdf.*` (purchase and spend);
- Terms `plans.p1–p7`, `refunds.p2`, `termination.p2–p3`, `law.p3`;
- `/refunds` (new articles `contract-rights` and `subscription`; `digital-content` removed, so the numbered cross-reference disappears);
- Privacy `dataCategories.i9`, `purposes.i3`, `retention.r4`/new `r9`/`r10`/`p3`, `processors.r5`/`r6`;
- the four retention places, FAQ, About, `/llms.txt`, and the contents of two e-mails.

**Owner decisions open:** 14 (proposal §6).

**Watch list.** `abonelik-yon` and `reklam-yon` sources and the extra 6502/MSY articles are proposed (§7), not added: the snapshot must move in the same commit.

## 2026-10-14 — applied: report findings the owner approved (not an agent run)

The owner's scope for Phase 4 was "report + live defects". Asked about the rest, the owner approved the copy/prompt-only findings and the existing-article edits that need no new field. Every text is the report's or the proposal file's, verbatim. Commits a245cfe (F1–F3) and 08a29a7 (the rest).
- **Live defects:** F1 (`documentNote.written_mandatory`), F2 (`official_deed` alert + note + `TYPE_RULES_TR.real_estate_sale`), F3 (`handwritten_surety` alert + note).
- **Copy:** F4 (`kinds.written_mandatory`), F12 (`kinds.notarized` + general-assembly approval), F13 (dead `paymentMethod.options.cash` deleted).
- **Prompt:** F8 (`contract-rules.ts` `BY_TYPE.employment`, KVKK Board 2026/2035).
- **Template text:**
  - F5 employment `workplace` and F9 employment `final_provisions`;
  - F10 NDA `term`;
  - `employment` and `nda` are now version 3.
  - The applied proposals were removed from `_oneriler/{employment,nda}.tr.md`.
- **Not applied:**
  - F6, F7 and F11 need new fields or form code;
  - P1 has no decision yet ("şimdilik karar yok");
  - P2–P7 are product decisions.

Gates: `check:i18n` (1310 keys, after deleting the dead key), `check:templates`, `tsc`, `eslint`, `export:templates`. `TYPE_RULES_EN.real_estate_sale` still carries the F2 error; it is unreachable while the only locale is `tr`, and is left as the charter says.

## 2026-10-14 — audit + statute verification + first watch triage (Txt.md Phase 4)

Mode: `audit` (read-only for templates, messages, prompts and migrations), plus statute verification and the first `watch` triage. Branch `legal/template-audit`. Started 2026-10-13 and was interrupted by a rate limit after the gates; finished 2026-10-14.

Full report: `docs/legal/2026-10-13-uyum-raporu.md` (the filename keeps the 13th because it is referenced elsewhere).

**Gates.**
- `check:templates` green: 4 templates; the key lists equal live `contract_types.section_keys` (read-only SELECT).
- `check:i18n` green: 1311 keys.
- `export:templates` OK.

**LIVE DEFECTS (shared copy, printed on documents).** All three are copy-only fixes in `messages/tr.json`, with exact text in the report.
- **F1** `formRequirement.documentNote.written_mandatory` — still unconditional ("belge taraflarca imzalanmadıkça hüküm doğurmaz") on every employment preview and PDF. Contradicts İş K. 8/1 and 8/3 and asserts a validity consequence 8/2 does not state. This is finding A of 2026-09-27, still open.
- **F2** `kinds.official_deed` / `documentNote.official_deed` and `TYPE_RULES_TR.real_estate_sale` — say "yalnızca tapu…" and cite TBK 237, which names no authority. Noterlik K. 61/A (verified today; in force since 1 July 2023, date secondary-sourced) lets notaries make the sale.
- **F3** `documentNote.handwritten_surety` — tells every surety to handwrite "müteselsil", while TBK 583/1 requires that only for a joint surety. It can push an ordinary surety into joint liability. `kinds.handwritten_surety` also states spousal consent without the TBK 584/1–3 exceptions.

`kinds.written_mandatory`: the first sentence is now conditional and correct. The second sentence ("ıslak imzalı", "bu türde") is F4, priority `orta`, alert only.

**Other findings** (see the report):
- F5: employment remote work vs İş K. 14/5 (`orta`).
- F6: rental `subject` dangling "kullanım amacı" (`orta`).
- F7: service `payment`, per-month/total and VAT (`orta`).
- F8: KVKK Board 2026/2035 → one line in `contract-rules.ts` employment (`orta`).
- F9: employment `final_provisions` "işçiye" (`düşük`).
- F10: NDA `term` (`düşük`).
- F11: deposit cap not checked on the form (`düşük`).
- F12: `kinds.notarized` lacks general-assembly approval (`düşük`).
- F13: dead `paymentMethod.options.cash` key (`düşük`).

None needs a migration. Proposal text sits in `_oneriler/{rental,employment,nda,service}.tr.md` for F5, F6, F7, F9 and F10, and in the report for the copy and prompt items.

**Statutes.**
- mevzuat.gov.tr was reachable. All 13 watched sources were read verbatim from the consolidated text.
- Upgraded to `verified 2026-10-14`: every `repo-asserted` row (TBK 583, 584, 339 ff., 352; TTK 595; HMK 12, 17; İş Mah. K. 6; KVKK 5/2-ç) and Noterlik K. 60/3 and 89 (previously secondary-sourced).
- Re-sourced to the consolidated text: every row previously read via Lexpera, the TBMM originals or reproductions (TBK 342/344/347 among them) — no substantive difference.
- 6502 SK 16 and VUK 253 / TTK 82 moved from secondary to verified.
- Mesafeli Sözleşmeler Yönetmeliği letters are now confirmed: 15/1-(ğ),(h) and 5/1-(h). Danıştay 6/5/2026 annulled 15/1-(ı),(j),(k).
- New verified rows: TBK 14–15, 115, 315, 322, 323, 334, 341, 343, 346, 348, 396, 484, 512; İş K. 14/4–6, 17, 22, 32, 37, 41, 53, 63; TMK 706; Noterlik K. 61/A; TTK 12.
- HMK 12 does not name lease claims. The template comment is accurate as worded, and the rental no-venue rule rests on HMK 17.
- Left as they were: the VERBİS decisions, Aydınlatma Tebliği, Silme Yönetmeliği, Başvuru Tebliği, Board decision 2026/347 and the third-party rows.

**Watch list and snapshots.**
- `watchlist.json` additions: TBK 322, 341, 343, 348; İş K. 14, 32, 37, 63; Noterlik K. 61/A. Nothing was removed.
- `check:statutes -- --skip-gazette --update-snapshots` seeded `statute-snapshots.json`: 13 sources, 66 articles.
- The re-run without the flag gave "66 aynı", exit 0.

**Watch triage** (Resmî Gazete 05–13.10.2026: 9 issues, 3 HITs, exit 2; all read):
- KVKK Board principle decision 2026/2035 (employer monitoring of corporate e-mail): **relevant** → F8.
- TTK 376 Tebliğ (date moved to 1/1/2028): irrelevant.
- VUK Genel Tebliği 596 (e-tebligat, VUK 107/A): irrelevant.

**Historical proposals** (23 `.tr.md`, 2026-09-18): 17 addressed (several with the new key or part of the proposal rejected), 5 still valid, 1 rejected. The `.tr.md` files now hold only the open items; the `.en.md` files are historical only.

Of the seven new keys that needed a migration, two remain: `nda.mutual` and `service.intellectual_property`, both product decisions.

**Product decisions open** (options are in the report, §8):
- P1 form-bound codes on the AI path. The `/llms.txt` discrepancy is resolved; `docs/legal/README.md` still says "not to produce that contract".
- P2 satış vaadi: a copy option is now possible.
- P3 `property_type` branching.
- P4 NDA `mutual`.
- P5 service IP / `special_terms`.
- P6 employment fixed-term and probation fields.
- P7 NDA penalty.

## 2026-10-13 — applied: second-run proposal (not an agent run)

The owner chose the recommended option everywhere:
- retention periods (b): payments 3 y after the contract is gone; unconsumed consents 30 d; runs when the contract is gone; activity 12 m; `llm_usage` 90 d; audit 3 y; creation counter 2 d; mailbox 12 m / 3 y;
- R4 path (i): the auth e-mail is overwritten;
- privacy checkbox (d): the box stays, "okudum ve anladım".

What shipped on branch `legal/privacy-retention`:
- migration `20261013120000_retention_purge.sql`, applied live with assertions 1–18 green;
- `scripts/close-account.mjs` with R1, R2 and R4 fixed, run end to end on a live test account;
- every text in the proposal, with the `{…}` placeholders replaced by words.

Two deviations:
- The `dataTrust.ai.body` badge names the real tab ("“Yapay zekâ ile” sekmesinde ilk cevabını gönderdiğinde"). The label "“Sıfırdan oluştur”" does not exist in the UI.
- `retention.r5Value`'s counter sentence says the counter rows are deleted "iki günü doldurduktan sonra … yeni bir sözleşme oluşturulduğunda, en geç aylık periyodik imhada". The proposal's plain "iki gün sonra" would be false while no contract is created.

Badges 1 (storage), 2 (PDF) and 5 (visibility) have no in-app badge. They appear only in the "Kısaca" box and Policy text, as the read advised (`docs/trust-claims.md`).

## 2026-10-13 (second run) — audit: retention periods, closure runbook, llm_usage, privacy checkbox, trust badges

Mode: `audit`, read-only. No code, message or migration edited. Proposal file:
`Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md`. This continues the first run of the day,
whose proposals shipped in dda08a2 with `retention.p3` Option B.

**LIVE DEFECT (shared copy).** KVKK Board principle decision 2026/347 (RG 24.03.2026, verified in substance) names
"okudum ve kabul ediyorum" in an aydınlatma context as unlawful and "okudum ve anladım" as the appropriate
statement. It also says aydınlatma texts are not contracts. Two shipped texts conflict with it:
- `auth.signup.privacyConsentLabel` is "<link>Gizlilik Politikası</link>'nı okudum, kabul ediyorum.";
- `legal.privacy.articles.controller.p2` calls the Policy "Kullanım Koşulları'nın ayrılmaz bir parçası".

Fix: keep the box and change its statement to "okudum ve anladım"; adjust `validation.privacyRequired`,
`dataCategories.i7`, `retention.r1Value` and `controller.p2`. `privacy_accepted_at` keeps its name.

**Closure runbook (a).** Option A of `retention.p3` is now justified, but say "silinir", never "anonim hâle
getirilir": the retained rows keep the uuid and `ls:<order id>`, so they are pseudonymised (Yönetmelik art. 4).
Gaps in the owner's plan:
- R1: Supabase soft delete nulls every `raw_user_meta_data` and `identity_data` key, so the consent timestamps the
  plan wanted to keep there are destroyed. They must be copied into the closure record first.
- R2: Yönetmelik 7/3 (verified) requires recording every deletion operation and keeping the record at least three
  years. Nothing records a closure or the planned purge.
- R3: `contract_documents` (the Storage paths) cascades away, so list the paths before deleting contracts.
- R4: the soft-deleted e-mail is `sha256(id + e-mail)`, which is testable given the uuid. Overwrite it, or word the
  text accordingly.
- R5–R7: scope = all workspaces the user owns (none shared today); identity check and the 30-day clock;
  third-party notice under Yönetmelik 12/1-(b) is a lawyer question.

`scripts/close-account.mjs` appeared uncommitted during this run; this agent did not write it.
- R1 is live there: step 6 keeps the two timestamps in `user_metadata` on the stated belief that soft delete leaves
  metadata alone. The `SoftDeleteUser` source (re-read verbatim) nulls every key.
- The script's own check passes vacuously on `{}`.
- R2 is open: no closure record is written.
- R3 is handled.
- R4: the profile e-mail is replaced, but the auth e-mail is left hashed.

**Retention periods (b).** Options with a recommendation per table. Recommended:
- payment/consent rows: kept while the contract exists, then three years from the last payment event (MSY art. 20,
  verified); unconsumed consents 30 days (checkout TTL 24 h in code);
- `workspace_activity`: 12 months;
- `contract_operation_runs`: first monthly run after the contract is gone;
- `llm_usage`: 90 days;
- `admin_audit_log`: 3 years (Yönetmelik 7/3 floor, once closure/purge records live there);
- `private.contract_creations`: 2 days, deleted inline plus a monthly backstop;
- support mailbox: 12 months general, 3 years for KVKK requests.

VUK/TTK periods do not attach to `contract_payments`: Lemon Squeezy is the MoR and invoice issuer, and the row is a
technical link. Mali müşavir teyidi. Yönetmelik 5/1 ties the policy duty to VERBİS registration. The operator
appears exempt (decision 2025/2393: only the employee criterion for non-balance-sheet keepers; secondary-sourced),
so the art. 11/3 three-month branch applies. A monthly job satisfies both branches. pg_cron is available but not
installed. The append-only triggers need one controlled purge exception, and security assertions must be updated.

**`llm_usage` disclosure (c).** Covered by extending `dataCategories.i5` (also discloses `contract_creations`) and
`purposes.i4` (legitimate interest, KVKK 5/2-(f) verified this run), plus a new retention row r8.

**Badges (e).**
- Candidate 1 is misleading as worded: storage is in Ireland, but hosting, AI, e-mail and payment process data
  abroad. Narrowed.
- Candidate 5 is overstated: platform admins can read `contracts` titles/status via RLS, and share links are an
  exception. Narrowed to the contract text.
- The others are true as scoped.
- A six-item "Kısaca" box is proposed.

Outside scope:
- `security.i1` is overstated for the same RLS reason;
- `aiProviders.p2` omits suggestions and drafting;
- `processors.p2` "kendi sunucusunda" should read "uygulamanın çalıştığı sunucuda";
- dead OpenAI keys.

**Statutes.** Added: KVKK 5/2-(f); GDPR 12(3), 13(2)(a); Yönetmelik 4, 5, 7/3, 11 (verified); Board 2026/347
(verified, substance); MSY 20/1 and TBK 146 (verified). Secondary only: VERBİS decisions, Tebliğ 5/1-(f), 6502 art.
16, VUK 253, TTK 82. Third-party rows: Supabase Auth soft-delete source; Vercel default region.

**Gates.** `check:templates` green (4 templates), `check:i18n` green (1299 keys).

## 2026-10-13 — audit: retention and account-closure copy (Txt.md Phase 1)

Mode: `audit`, read-only. No code, message or migration edited. Proposal file:
`Hazır Şablonlar/_oneriler/2026-10-13-gizlilik-saklama-okumasi.md`. Scope: the uncommitted
`legal.privacy.articles.retention.*` / `rights.p4` / `legal.terms.articles.termination.p3` /
`legal.effectiveDate` diff, and the in-app strings (`auth.signup.retentionNote`,
`dashboard.pages.settings.data.*`, `contact.channels.privacy.body`, archive copy) against
`docs/privacy-retention-ux.md` §1, the migrations and a read-only live-DB query.

**Blocking finding (F1–F4, F7).** Privacy r4/r5, `retention.p3`, `rights.p4`, Terms
`termination.p3`, the signup note and Settings item (b) say payment/consent records and the
append-only logs are **never** deleted ("silinmez", "bu talepten etkilenmez"). KVKK 4/2-(d) and
7/1 (verified today) make deletion mandatory once the processing reasons cease. Yönetmelik 12/1-(c)
(verified) allows only a **reasoned refusal while the conditions persist**. The absolute contradicts a
mandatory rule and contradicts `retention.p2` in the same article. Fix: "saklama sebebi devam ettiği
sürece saklanır" everywhere, with no invented duration. The current p3 also used the future participle
"silinebilecek".

**Live compliance gap (not a text defect).** `retention.p2` states the KVKK 7/1 rule, but nothing
in the product can honour it for `workspace_activity` / `admin_audit_log` /
`contract_operation_runs`. The append-only triggers block both DELETE and an anonymising UPDATE, and
no end-of-reason date exists for payment/consent rows. Yönetmelik art. 11 (verified) sets a deadline
once the duty arises (≤ 6 months, or 3 months without a policy obligation; which branch applies is not
established). Owner + lawyer decision. Avukat teyidi gerekir.

**Facts confirmed.** 300 s signed URLs; no `.delete()` in `src/`; `contracts_delete_admin` is
still live, so "Arayüzde sözleşme silme işlevi bulunmaz" is right only with "Arayüzde"; share
links have no expiry and work in `ready` and `shared` and stop while archived; `email_sends` rows
> 2 days are purged on **any** `claim_email_send` call; the table also holds share-recipient address
hashes, which no retention row mentioned (F5, F6). Minor coverage: server access logs and
interface-language preference (F9).

**Outside the diff.** `dataCategories.i8` calls the IP hash "geri döndürülemez". It is unsalted
SHA-256 with a fixed prefix, so it can be reversed (O1). `llm_usage` is undisclosed in data
categories, purposes and retention (O2). The privacy-policy checkbox "kabul ediyorum" frames a notice as
consent (O3, unverified, lawyer). `effectiveDate` must match the actual deploy day (O4).

**Statutes.** Rows added to `statutes.md`: KVKK 4/2-(d), 7/1–3, 11/1-(e), 13/1–3; Yönetmelik
7/1, 11, 12/1; Başvuru Tebliği 5/1. mevzuat.gov.tr did not resolve. Sources are a consolidated copy of the
official PDF and kvkk.gov.tr.

**Gates.** `check:templates` green (4 templates), `check:i18n` green (1290 keys).

## 2026-10-06 — four-template corrections applied at the owner's request

Scope and primary sources: `2026-10-06-template-review.md`. All four templates are
version 2; existing article keys retained, no database migration or saved-contract
rewrite. Rental security/expiry and automatic employment probation defects are
resolved in source and demo. Empty optional end date/leave/NDA scope select complete
alternative clauses. Shared AI safeguards added to draft, edit and suggestion paths.
Historical proposals remain for context; they do not override the revised source.

Verification: `check:templates` (four templates), `check:i18n` (1141 keys), ESLint
and production build passed. 22 local Playwright tests passed (7.3s), covering
template alternatives, guided flow, four demos and input/auth gates. Template
Markdown exports regenerated. No authenticated live model call made.


## 2026-09-30 (fifth run) — review: owner's Paddle texts, credit system removed

Mode: `review`, read-only; the caller applied the edits. Proposal file:
`Hazır Şablonlar/_oneriler/2026-09-30-paddle-uyum-okumasi.md` (per-item verdicts, EN
translations, Privacy/Terms replacements).

**The owner's decision supersedes the earlier "keep it weak" note.** The refund policy is
replaced by the owner's text: Paddle as merchant of record, the chargeable operation (a
contract's first PDF), a digital-content exception with an express pre-payment consent, full
refund in three listed cases (not generated/delivered; duplicate payment; never downloaded
within 14 days), request channels, abuse, statutory rights. The consent is now a mandatory
checkbox recorded server-side per purchase (user, contract, time, policy version
`2026-09-30`, Paddle transaction id), which is what makes the "you acknowledge that you
consented" sentence legitimate.

**Three minimal changes, applied on the owner's choice:** article 3's last sentence opens
with "4. maddede sayılan hâller ve 7. madde saklı kalmak kaydıyla" (the absolute wording
contradicted the duplicate-payment refund); the Terms sentence ends "İstisnalar ve
ayrıntılar İade Politikası'ndadır"; the price-card note says "Teknik hata veya mükerrer
ödeme durumunda tam iade edilir".

**Residual risk, unchanged by wording.** Paddle Refund Policy s. 2.3 lists Turkey with a
14-day right and writes the express-consent exception only for EU/EEA/CH/UK (s. 2.2.4);
s. 2.1 lets unwaivable local rights override. MSY art. 15 (verified, substance) means the
rule does not contradict Turkish mandatory law, but Paddle decides refunds and may refund a
Turkish buyer after delivery; the policy says it applies together with Paddle's.

**Privacy and Terms.** Credit wording removed: `dataCategories.i5` (AI run counts), new
`i9` (payment and consent records, no card data), `purposes.i3` (adds KVKK 5/2-e for the
consent record — row added to `statutes.md`), `retention.p3` (the caller narrowed
"değiştirilemez" to the activity and admin logs, since payment rows change status on a
refund; the lawyer's note asked for exactly that). Terms `plans.p2` rewritten to the new
model, `plans.p3` deleted, `aiOutput.p3` no longer says "riskleri".

**Not changed:** `review-tool.ts` still says "risk" in the tool description — a `prompts`
edit and an unproven tool-schema change, left for its own run.

## 2026-09-30 (fourth run) — review: "Risk kontrolü" → "Tutarlılık kontrolü" rename

Mode: `review`, read-only; the caller applied the edits. The feature name "Risk kontrolü" /
"Risk check" read like a legal assessment; what `/review` does is flag party-name, date,
payment-schedule, undefined-term, empty-field and conflicting-clause inconsistencies
(`src/lib/ai/review-tool.ts`). Renamed to "Tutarlılık kontrolü" / "Consistency check" in
every visible string. Legal pages: 8 `legal.*` keys × 2 locales (Terms `aiOutput.p3`,
`plans.p2`; Refunds `scope.p1`; Privacy `aiProviders.p1/p2`, `sharing.p2`,
`processors.r2Value/r3Value`). Wording only, no change of meaning: nothing billed
differently, no new processor, no new claim. Disclaimer strength checked — `aiOutput.p3`
keeps "hukuki görüş değildir" and "geçerliliğine ilişkin bir teyit oluşturmaz" and now
reads "tüm tutarsızlıkları veya riskleri tespit ettiği iddiasını taşımaz". Paddle-facing
text (Terms `plans.p6`, `/refunds`, Privacy `processors.r5`) unchanged.

**Gates.** `check:i18n` green (1410 keys; the unused `dashboard.api.comingSoon` was
removed in the same change).

## 2026-09-30 (third run) — audit: owner-dictated "one payment = one contract's PDF" wording

Mode: `audit`, read + notebook only. The owner dictated fixed sentences for the Paddle
application: Terms art. 2 (`definitions.i6` "Kredi" deleted, `i3` without "kredi
bakiyesi"), Terms art. 7 (`plans` title "Ücretler", new `p2`/`p3`/`p5`, `p4` deleted),
`terms.metaDescription`, `termination.p3` ("Ödeme ve kullanım kayıtları"), Refund Policy
`eligibility.p1/p2`, and a new mandatory checkbox on the payment screen ("PDF belgesinin
hemen teslim edilmesini ve bu nedenle cayma hakkımın sona ereceğini kabul ediyorum").
The caller applies the edits; this run touched no message file, code, template or
migration. Privacy Policy is not being changed.

**Gates.** `check:templates` green; `check:i18n` green (1411 keys).

**Blocking.** None strictly: no sentence is false and none contradicts a mandatory
provision once read together with `refunds.consumerRights.p1` and `terms.plans.p5`,
which both stay.

**Findings (non-blocking, strongest first).**

1. **`refunds.eligibility.p1` now puts the 14-day window on the non-delivery case.**
   Before, p1 was a general "may request within 14 days" and p2 (full refund when the
   PDF was not delivered) carried no time limit. The new p1 reads "paid but the PDF could
   not be generated or delivered → refund may be requested within 14 days". A payment
   for a PDF that was never delivered is a non-performance claim, not a withdrawal; the
   14-day period of 6502 SK art. 48 is the withdrawal period and does not cap it. The
   sentence is saved only by `consumerRights.p1` ("hiç ifa edilmeyen … hizmete ilişkin
   haklarını sınırlamaz"), so the page now says two things a reader must reconcile.
   Nearest to the line of all findings. Minimal fix: drop "ödeme tarihinden itibaren 14
   gün içinde" from p1 (the period still appears in Paddle's policy and in `request.p2`),
   or never refuse a day-15+ non-delivery request in practice. Avukat teyidi gerekir.
2. **"oluşturulmamış" (paid, not yet generated) dropped from the full-refund case**
   (added in the second run, finding 3, because withdrawal before delivery is beyond
   doubt). Harmless only if checkout and generation are one step, as new `plans.p2`
   says ("Ödeme PDF oluşturulurken alınır"). If the wired flow ever leaves a paid,
   ungenerated state (payment → webhook → credit → user generates later), the consumer
   still has the withdrawal right via the reservations, but the page no longer says so.
3. **The checkbox is consistent with MSY art. 15 (instantly delivered intangible
   goods / performance begun with the consumer's approval) and doubles as the art. 5
   information that the right is lost** — substance verified 2026-09-29, not cited.
   Three caveats: (a) UI-only, unrecorded — the seller bears the burden of proof, so
   when checkout is wired it needs a server-side record (timestamp + wording version;
   migration), and then `privacy.dataCategories.i7` (consent records) must widen;
   (b) the seller is Paddle, and whether a consent taken on our screen serves the
   merchant of record is unverified (same open lawyer question as 2026-09-29/30);
   (c) show it only on the paying path, never to exempt or hand-credited accounts.
   `deliveredDocuments.p2` must keep its "izin verdiği ölçüde" qualifier: Paddle may
   still refund a Turkish consumer after delivery (Refund Policy s. 2.3).
4. **`plans.p2` "Ödeme PDF oluşturulurken alınır"** reverses the second run's choice
   (finding 5 there) to describe a deduction instead of a collection. It is a rule
   statement, not a claim that a purchase can be made today, and p6 is unchanged; but
   CLAUDE.md "Payments" says the legal copy "claims no purchase that cannot be made
   today" — the caller should re-read that rule against the new p2. Integration
   constraint that keeps p2 true: one order = exactly `operation_costs.pdf_generate`
   credits (never a bundle), and a price change moves the money price, never the credit
   cost, or `p5` ("ödemesi daha önce yapılmış sözleşmeleri etkilemez") turns false for a
   paid-but-unspent balance.
5. **`plans.p3` "İlk sözleşmenin PDF'i ücretsiz olabilir"** — signup grants nothing and
   no mechanism exists; permissive, not untrue (same assessment as the old trial-credit
   sentence). Simplest honest option is deletion; owner decision.
6. **Terminology drift Terms ↔ Privacy.** Terms `termination.p3` says "Ödeme ve kullanım
   kayıtları" and points to the Privacy Policy, which still says "kredi hareketleri"
   (`dataCategories.i5`, `retention.p3`) and "Kredi kullanımının takibi" (`purposes.i3`)
   — now an undefined term in the document set. Not false (the ledger exists). Align on
   the next Privacy edit. Non-exempt users also still see "Kalan kredi" / "Kredi
   hareketleri" in the app UI while the Terms no longer define a credit.
7. **Deleted `plans.p4`** (non-transferable, not redeemable, no expiry): nothing in the
   new text says what happens to a paid balance left in a workspace after a failed
   generation; the refund article covers the consumer side. No mandatory rule requires
   the sentence.

**Citations.** Nothing newly cited in shipped text; `plans.p5` keeps naming 6502 SK
(row verified 2026-09-29). `statutes.md` not touched.

## 2026-09-30 (second run) — audit + drafting: site legal copy for Paddle as merchant of record

Mode: `audit` plus drafting of site legal copy (not contract templates). The owner chose
**Paddle** as the next payment provider; the integration is not wired (no checkout, the
PDF route still answers 402), but the legal pages must name Paddle for its domain review.
Deliverable: a JSON of final strings handed to the caller (scratchpad `paddle-copy.json`,
31 keys per locale + 3 removals + the `legal.refunds` article schema). No message file,
code, template or migration touched by this run.

**Gates.** `check:templates` green; `check:i18n` green (1392 keys) before drafting. The
JSON was self-checked for tr/en key parity, `{ownerName}`/`{tradeName}` arg parity, no
tag characters, no guarantee wording, metaDescription 163/160 chars.

**What was read at Paddle (all 2026-09-30, via WebFetch — a summarising fetch, so quotes
are as returned, not a byte-for-byte read):**

- Buyer Terms (`paddle.com/legal/buyer-terms`, same document served at
  `/legal/checkout-buyer-terms`; last updated 31 March 2026): accepted "by completing a
  Transaction"; "Paddle is an authorised reseller of Products for Suppliers, which means
  you purchase the Product from Paddle"; entities by buyer location — Paddle.com Inc.
  (US), Paddle.com (Canada) Ltd. (Canada), **Paddle.com Market Limited** (England and
  Wales, no. 8172165; rest of world, so Turkey); "Charges" include applicable taxes;
  transaction confirmation is e-mailed; refunds point to the Refund Policy.
- Refund Policy (`paddle.com/legal/refund-policy`, last updated 31 March 2026): base rule
  "Unless required by applicable law, all Transactions are non-refundable"; s. 2.3
  **Turkey / Israel** — 14-day statutory right to withdraw from "some digital content and
  service contracts", request within 14 days of the Transaction; discretionary refund if
  requested within 14 days; request via the support link in the receipt or paddle.net
  "Request refund"; refunds "using the same payment method where possible and within 14
  days of approval".
- Privacy notice (`paddle.com/legal/privacy`, updated 16 March 2026): the Paddle entities
  are **controllers** of buyer data; collects billing address, payment method, card
  details, IP/device, e-mail.
- Help centre: as merchant of record Paddle calculates, charges and remits sales tax/VAT
  and issues compliant invoices. Domain review: Terms, Refund Policy and Privacy Policy
  reachable from navigation; the legal name (preferred for sole proprietors) in the Terms.

**Findings.**

1. **The express-consent basis is not confirmed for Turkish buyers.** The Buyer Terms'
   "agreed during your Transaction to immediate supply" clause (s. 15) is written for
   EU/EEA and UK consumers only, and the Refund Policy's "express consent to waive"
   exception sits under s. 2.2 (EU/EEA/CH/UK), not under s. 2.3 (Turkey/Israel). The
   owner's stated basis for "no refund once the PDF is delivered" therefore could not be
   asserted. `legal.refunds.articles.deliveredDocuments.p2` asserts no consent and says
   "to the extent the applicable legislation and Paddle's Refund Policy allow" — true
   whether or not Paddle's checkout collects a waiver from a Turkish consumer. The
   Turkish-law footing remains the MSY art. 15 exception for instantly delivered
   intangible goods (substance verified 2026-09-29; not cited in the copy).
2. **Paddle, not the Company, decides and pays refunds.** As reseller Paddle is the
   seller; its s. 2.3 may lead it to refund a Turkish consumer inside 14 days even after
   delivery. The copy cannot bind Paddle and does not pretend to. Operational consequence:
   a refund of an already-spent credit is the unhandled case in `docs/open-items.md`
   ("Refunds and chargebacks are not handled").
3. **Full-refund case widened by one word**: "oluşturulmamış, oluşturulamamış veya …
   teslim edilememiş" — paid but not yet generated is included, because nothing has been
   delivered and a consumer's withdrawal right is then beyond doubt.
4. **Terms art. 1** now names the individual in prose via `{ownerName}` / `{tradeName}`
   and adds one sentence that "Şirket"/"Company" is a defined term only, not a statement
   that a commercial company exists.
5. **`plans.p1` kept unchanged** (USD denomination is coherent with a foreign merchant of
   record). **`plans.p2` rewritten** around the credit deduction instead of "fee collected
   at generation": true for purchased, hand-credited and exempt accounts, claims no
   purchase is possible today. **`plans.p6`** names Paddle.com Market Limited and group
   companies as "kayıtlı satıcı (Merchant of Record)" and "çevrim içi yeniden satıcı"
   (Paddle's own "authorised reseller"); "Yetkili Satıcı" avoided — in Turkish commerce it
   reads as an authorised dealer.
6. **Privacy.** `processors.p1` carves Paddle out of "only on the Company's instructions"
   and calls it a separate controller; `r5` names the entity, the US/Canada entities, the
   data Paddle collects directly, and points to Paddle's privacy notice; `transfers.p2`
   adds the payment provider; `r6Value` "ödeme bildirimi" → "satın alma sonrasında
   gönderilen PDF bildirimi" (what `buildPdfReadyEmail` is). "Kart bilgileri … hiçbir
   zaman ulaşmaz" still not used: Paddle's API exposes card type/last four to sellers, so
   the copy says only that payment-instrument details are collected by Paddle and neither
   processed nor stored by the Company — **the integration must not persist them**.
7. **Not changed, revisit when the integration is wired:** `privacy.dataCategories.*` (no
   purchase-record category: transaction id, amount, country as received from Paddle),
   `privacy.purposes.i3`, `terms.plans.p3` ("trial credit may be granted" while signup
   grants nothing — permissive, not untrue).

**Unverified / needs a lawyer.**

- Whether Paddle's checkout takes an express immediate-supply consent from a Turkish
  consumer — not confirmed; wording does not depend on it.
- An unofficial account (dev.to, one seller) reports Paddle's reviewers rejecting a refund
  policy for "qualifiers" and asking for "unconditional refund terms matching our standard
  policy". Paddle's own domain-review page states no content requirement. If the review
  objects, the fallback is an unconditional 14-day refund (owner decision).
- Applicability of the Turkish distance-contract rules when a foreign merchant of record
  sells to a Turkish consumer, and who owes the pre-contract information — still open
  (first raised 2026-09-29). Avukat teyidi gerekir.
- Whether the published price is tax-inclusive towards Turkish consumers depends on how
  the Paddle price is configured; the copy says only that Paddle calculates and collects
  applicable taxes.

**Citations.** No statute is newly cited in the drafted copy (the existing "ilgili
mevzuat" register is kept). Paddle documents recorded in `statutes.md` under a new
"Third-party terms relied on" section with today's check date.

## 2026-09-30 — audit: provider-neutral payment copy after Creem removal

Mode: `audit`, scoped to the caller's proposed replacements for
`legal.terms.articles.plans.p6`, `refunds.p2`, `refunds.p3` and
`legal.privacy.articles.processors.r5Label/r5Value` (both locales). Interim state: no
payment provider, no checkout, nobody can pay; PDF only for billing-exempt accounts and
hand-credited workspaces. No message file, code, template or migration touched; findings
returned to the caller as text.

**Gates.** `check:templates` green; `check:i18n` green (1413 keys — the drop from 1435 is
the caller's in-progress Creem removal).

**Findings.**

1. **`refunds.p2` — the consent assertion must not survive the checkout.** The 2026-09-29
   follow-up closed the consent gap through Creem's Buyer Terms; that basis is gone with
   the provider and the `withdrawalNotice` dialog. "Kullanıcı … açıkça onay verir" would
   now state a consent no screen collects and nothing records — the misleading-clause
   pattern (reads as enforceable for the seller, is not). Recommended: drop the assertion
   and let the statute work — describe the PDF as instantly delivered digital content,
   defer withdrawal to "ilgili mevzuat", "no refund after delivery" only "to the extent
   those provisions allow". Restore a consent sentence only together with an own consent
   step and record.
2. **`plans.p6` and `processors.r5` — present tense states a collection that does not
   happen.** Made conditional ("çevrim içi ödeme alındığı hâllerde"); true in both the
   interim and the future state. "Ödeme hizmeti sağlayıcısı" is a regulated term of art —
   use the plain "ödeme sağlayıcısı" until the provider's status is known. "Hiçbir zaman
   ulaşmaz" dropped from r5: an absolute about an integration that does not exist.
3. **`processors.r5` row — keeping it is acceptable** as a conditional recipient category
   (KVKK art. 10/1-c speaks of to whom data *may* be transferred), but not as a present
   fact under `processors.p1` ("aşağıdaki … yararlanılır … yalnızca Şirket'in talimatları
   doğrultusunda"): a payment provider handles card data as its own controller.
4. **`refunds.p3`** — acceptable as proposed.
5. **Hand-credited workspaces.** If a manual credit is ever given against money received
   off-platform, the Company is the distance seller with no pre-contract information and
   no consent step. Manual credits should stay unpaid grants until that exists.
6. Still presupposing the old payment model (key paths reported to the caller):
   `terms.plans.p1` (USD denomination), `terms.plans.p2` (pay → credit → deduct in one
   step; "Ödeme tamamlanmadan ilgili PDF oluşturulmaz"), `privacy.processors.p1`,
   `privacy.processors.r6Value` ("ödeme bildirimi" — the payment email has no caller as of
   today), `privacy.purposes.i3`, `privacy.transfers.p2`, `privacy.dataCategories.*` (no
   billing-identity category once the Company invoices itself).

**Citations.** MSY art. 15 re-read in substance (instant electronic performance / instantly
delivered intangible goods; still cite without the bent letter). KVKK art. 10/1 (a)–(c)
wording confirmed against kvkk.gov.tr's own summary page and consistent reproductions —
row upgraded to `verified 2026-09-30` for those three items only. Nothing new is cited in
the recommended copy ("ilgili mevzuat" only).

**Open, needs a lawyer / accountant.** With no merchant of record the individual owner is
the seller: invoicing/tax registration (`legal.entity.taxOffice` is empty), the published
address (already a launch blocker) and the USD price towards Turkish consumers all have to
be settled before any new provider goes live.

## 2026-09-29 — audit: Acceptable Use Policy, refund article, AI-model notice

Mode: `audit`, scoped to today's uncommitted legal copy prepared for Creem's account review:
`legal.acceptableUse.*`, `legal.terms.articles.refunds.*`, `plans.p6` (edited sentence),
`acceptableUse.p3`, `about.data.aiModels`. No message file, code, template or migration
touched. Deliverable: `Hazır Şablonlar/_oneriler/2026-09-29-aup-refunds.md` (not a
template id, so `export:templates` ignores it).

**Gates.** `check:templates` green; `check:i18n` green (1435 keys).

**Finding (open, not a shipped-template defect).** The refund article's "no refund once the
PDF is delivered" relies on the Distance Contracts Regulation's instant-electronic-performance /
consent-based withdrawal exceptions, but the PDF checkout dialog neither informs the consumer
that withdrawal is lost nor collects consent, and nothing records it. Recommended: a required
checkbox in the checkout dialog plus a server-side consent record (needs a migration). Until
then the current p2 (with its statutory reservation) must stay as is. Also: move the consumer
reservation to a standalone p4; align `plans.p6` with refunds p3 (requests go to the support
email, not "through Creem"). Applicability of Turkish MSY when a foreign MoR sells — lawyer
confirmation needed.

**Follow-up (same day).** Consent gap closed via Creem Buyer Terms (read 2026-09-29: seller
Armitage Labs OÜ; buyer gives prior express consent to digital-content delivery within the
14 days and acknowledges loss of withdrawal; accepted by completing the purchase) instead of
an own checkbox. Re-read `refunds.p2` (OK) and `checkout.withdrawalNotice` (OK in wording; EN
"our" dropped for parity suggested). Remaining: the notice renders *below* the card frame in
`pdf-checkout-dialog.tsx` — move it above; no own record of which notice text was shown;
MSY applicability to a foreign MoR still needs a lawyer.

**Citations.** 6502 SK upgraded to `verified 2026-09-29` (Act identity + art. 48, secondary
sources). MSY art. 15 and art. 5 added, `verified 2026-09-29` for substance only — current
bent letters disputed between sources after the 2022 amendment and Danıştay annulments; cite
without a letter. mevzuat.gov.tr PDF unparseable from this machine.

## 2026-09-28 — audit: second guide batch + `/yapay-zeka-ile-sozlesme-hazirlama`

Mode: `audit`, scoped to the five new uncommitted guides
(`realEstateSalePromiseVsSale`, `employmentProbationPeriod`, `ndaBreachPenaltyClause`,
`freelanceIpTransfer`, `missingFieldsInContract`) and the commercial page's
`aiDrafting.*` copy. Informational pages, so fixes were applied directly in
`messages/{tr,en}.json` at the caller's request. `ai-drafting-faq.ts` holds ids only —
no change. `guides.ts`: comments only (stale "numbers not given" block and two
"ürün üretmez" CTA comments). `dashboard.interview.*` (another session's work) was
guarded byte-for-byte by the edit script. No template, migration, interview-engine
file, `/terms`, `/privacy`, `/about`, `llms.txt` or `CLAUDE.md` touched.

**Gates.** Before: `check:templates` green, `check:i18n` green (1375 keys). After:
`check:i18n` green (1396 keys — the growth is the other session's, this run added no
keys); `npx tsc --noEmit` (tsbuildinfo removed) **exit 0** on the final run — an intermediate run showed two errors in `src/app/[locale]/(site)/blog/feed.xml/route.ts`, another session's untracked work (stale route types), which cleared without any change from this run. eslint clean on
`guides.ts`.

**Citations.** Kept, already `verified 2026-09-27`: TBK 12, HMK 200, FSEK 52.
Newly verified and **added as numbered citations**: TBK 237 (real-estate guide),
İş K. 15 (probation guide), TBK 179, 180, 182 (NDA penalty guide). Verified, used
**without** a number: TMK 705 (ownership passes on registration), TTK 22 (merchant
cannot ask for penalty reduction). **Not verified**, used without a number and hedged
"uygulamada / in practice": Noterlik K. 60/3, 89 (notarial *düzenleme* form of the
promise) — only secondary summaries were read, and some say land-registry offices can
also draw up a promise, so the guide never says "only a notary". Sourcing caveat as on
2026-09-27 (verbatim reproductions, not mevzuat.gov.tr). No citation was removed.
EN citations follow the existing public-guide convention ("Code of Obligations
art. 237"), not the `TBK art.` short form, so the ten guides read alike.

**What was wrong, and was fixed (tr and en carry the same claim):**

1. **Real estate — the product claim was wrong for the promise.** s3/q3 said that
   describing *either* type makes the screen show "which form is required". There is
   no satış-vaadi code; the best case is classification as `real_estate_sale`, whose
   warning (`official_deed`) names the **land-registry deed** — the wrong authority for
   a promise, which needs a notary. Now says exactly that. q3 no longer answers
   "Hayır" to "can it draft…" (the AI path can produce text — log 2026-09-27 finding B).
   Also: "the sale agreement transfers ownership" corrected to "ownership passes on
   registration" (TMK 705); "invalid" softened to "as a rule" (case law recognises
   abuse-of-right exceptions); "signature certification is not enough" added.
   Keys: `metaDescription`, `answer`, `sections.s1/s2/s3.body`, `faq.q1/q2/q3.answer`.
2. **Probation — omitted the rule that matters most.** İş K. 15 applies "when the
   parties put a probation clause into the contract"; there is no default probation.
   The guide implied one and described the template's "yasal deneme süresi içinde…"
   sentence as a reminder of a statutory right. Now: probation exists only if agreed,
   the template clause does not agree one or its length, state it explicitly. Scope
   limited to Labour-Act contracts. Unverifiable "the excess has no probation effect"
   replaced by the statute's own point (only a collective agreement can extend).
   TR q1's "tek taraflı kararlaştırma" (a contradiction in terms) fixed. EN
   "without paying severance" → "without compensation" (statute: *tazminatsız*).
   Keys: `metaDescription`, `answer`, `sections.s1/s2(en)/s3.body`, `faq.q1/q2/q3`,
   `cta.note`.
3. **NDA penalty — one-sided picture of the penalty.** Added the verified limits that
   stop a user reading a large penalty as automatically enforceable: judge reduces an
   excessive penalty of its own motion (TBK 182/3), merchant exception (TTK 22),
   excess loss needs fault (TBK 180/2), and that by default the creditor claims
   performance **or** penalty (TBK 179/1), so the clause should say whether it is
   cumulative. HMK 200 was tied to "asserting the breach" — a breach is a fact, not a
   legal transaction; now tied to proving the agreement and the penalty. EN q2 said
   the penalty "removes" the burden where TR said "lightens": both now say "up to the
   agreed amount". Keys: `answer`, `sections.s1/s3.body`, `faq.q1/q2.answer`.
4. **Freelance IP.** "Moral rights' exercise can be left to another" was unverified —
   removed; moral rights now "personal and as a rule not transferred like economic
   rights". "Must state when the transfer takes effect" was presented as a legal
   requirement — now advice. Product claim "the system never invents a rights transfer
   — you write that clause" was wrong for the AI path (a draft may contain one if the
   user mentions it) — now "may be written; check each right is listed".
   Keys: `answer`, `sections.s2/s3.body`, `faq.q3.answer`, EN `metaDescription`
   (apostrophe pushed it to 160 rendered).
5. **Missing fields — absolute product claims narrowed to what code guarantees.** The
   template path is deterministic (`render.ts`: required-but-empty → placeholder);
   the AI path is a prompt rule. "Asla uydurmaz / never invents anything" narrowed to
   facts (party name, amount, date) and the AI half now says the model is instructed
   to mark rather than invent, plus "check every draft". TR meta suffix aligned with
   repo usage (`SözleşmeAI’ın`). Keys: `metaDescription`, `teaser`(en), `answer`,
   `sections.s3.body`, `faq.q3.answer`.
6. **`aiDrafting.*`.** TR `templates.formNote` called kefalet and limited-share
   transfer "resmî şekle tabi" — kefalet is handwritten written form, TTK 595 is
   notarised signatures; now "kanunda özel bir şekle bağlı", matching EN. `formWarning`
   said *any* form-bound contract triggers a warning — only the four coded types do,
   and only when classified so; now conditional and enumerated (same for `formNote`,
   `faq.formBound`). `lead` / `neverInvent` narrowed to facts; EN "never invents"
   → "does not invent" to match TR. Pricing copy checked against billing: accurate, no
   figures.
7. Meta lengths: every guide meta now ≤155 rendered (incl. yesterday's
   `leaseEssentials` tr 156 / en 158, trimmed).

No legal-guarantee wording, e-signature, petition, "coming soon" or price figure in
scope before or after (scanned).

**Findings NOT fixed (outside edit scope):**

- **E — shipped template clause, flag as live defect.** `employment.term`: "Yasal
  deneme süresi içinde taraflar sözleşmeyi bildirim süresine uymaksızın feshedebilir"
  (EN "During the statutory probation period…"). İş K. 15 (verified today) has no
  statutory default probation; the sentence suggests a termination freedom that exists
  only if a probation period is agreed, and agrees none. Whether a court would read it
  as a 2-month probation clause is unsettled — avukat teyidi gerekir. The fix already
  exists as `_oneriler/employment` → `start_date` proposal (explicit `probationMonths`
  field, `omitWhenEmpty`); needs a `clause` run plus a registry field.
- **F — product gap.** No satış-vaadi contract type; a described promise is at best
  classified `real_estate_sale` and warned about the land registry, not the notary.
  Product decision (new code + `form_requirement = notarized` migration) or a
  `formRequirement.kinds.official_deed` wording that mentions the promise.
- **G — unverified support.** Noterlik K. 60/89 and the land-registry-can-also-draw-up
  question — verify verbatim before any number is printed.
- Findings A–D from 2026-09-27 still open.

**Next run.** Rental live defects (TBK 342, 347/1 — verify first), finding A, then E.

## 2026-09-27 — audit: public guide texts (`guides.*`, both locales)

Mode: `audit`, scoped to the new, uncommitted `/guides` section
(`src/components/guides/guides.ts` + `messages/{tr,en}.json → guides.*`). These are
informational pages, not contract text, so the deliverable was a direct edit of the
message files (requested by the caller) rather than an `_oneriler/` proposal. No
template, migration, `/terms`, `/privacy`, `/about` or `llms.txt` touched.

**Gates.** Before: `check:templates` green (4 templates, tr/en parallel), `check:i18n`
green (1239 keys). After: `check:i18n` green (1239 keys, no keys added or removed),
`npx tsc --noEmit` exit 0 (tsbuildinfo removed first), eslint clean on `guides.ts`.

**Citations verified** (all six the guides use, plus five supporting rows; see
`statutes.md` for source per row and the sourcing caveat — mevzuat.gov.tr was
unreachable from this machine, so Lexpera consolidated texts and agreeing verbatim
reproductions were used): TBK 12, HMK 200, İş K. 8/1, 8/2, 11/1, 2918 SK 20/d → all
`verified 2026-09-27`. Added and verified: İş K. 8/3, TBK 393, 470, 502, FSEK 52.
No citation had to be removed.

**What was wrong in the guide text, and was fixed (tr and en carry the same claim):**

1. **HMK 200 was cited for a rule it does not contain.** The lease guide said "the
   contract is made in at least two copies … (HMK m.200)". Art. 200 is the written-
   evidence requirement above a revalued value threshold; it sets no copy count. Now:
   two copies is stated as *practice*, and HMK 200 as the reason each party should keep
   a signed copy. No threshold amount is printed (it is revalued yearly).
   Keys: `leaseEssentials.{metaDescription,answer,sections.s2.body,faq.q1.answer}`.
2. **Lease guide promised template behaviour it does not have.** "The lease template
   asks for every item above" — the template has no field for the property's nature or
   intended use (that is the pending `_oneriler/rental` `subject` proposal). Rewritten
   to list the fields it actually has and to say what the user must add.
   "mutlaka yer almalıdır" / "must identify" softened: beyond the thing and the rent,
   those items are good practice, not legal essentials. Deposits are not mentioned
   anywhere in the guides.
3. **Employment guide misdescribed the product's warning.** It said the written-form
   notice appears "when the interview finds the contract is fixed-term or over a year".
   The notice is driven by `contract_types.form_requirement` (`employment =
   written_mandatory`, read 2026-09-27) and shows on **every** employment document; the
   user evaluates the condition. Keys `s3.body`, `faq.q3.answer`.
4. **Employment guide: conditional rule sharpened.** FAQ q1 said an indefinite contract
   needs writing "once it exceeds a year" — neither the statute's wording ("bir yıl ve
   daha fazla") nor settled for indefinite-term contracts. Now states the 8/2 rule and
   recommends writing without classifying the user's contract. 11/1 now described as
   the statute does it: a fixed-term contract is *defined* as one made in writing on
   objective conditions. Added the verified 8/3 duty (written statement within two
   months) because it is the practically useful consequence of *not* writing.
   Keys: `answer`, `metaDescription`, `sections.s1.body`, `s2.body`, `faq.q1/q2.answer`.
5. **Vehicle guide understated 2918 SK 20/d.** It said a non-notarised sale agreement
   "can record the agreed terms but does not transfer ownership". The statute says such
   sales and transfers are **geçersiz** (invalid). Rewritten on the statute's own words,
   limited to *registered* vehicles as the text is.
6. **Vehicle guide made a product claim the code does not support** — see finding B
   below. "SözleşmeAI does not produce this type" became "has no ready-made template;
   if you describe it, the contract screen warns about the required form; no text from
   SözleşmeAI replaces the notary". Keys: `metaDescription`, `teaser`, `answer`,
   `sections.s1/s2/s3`, `s2.heading`, `faq.q1/q2/q3.answer`, `cta.note`; and
   `guides.index.metaDescription`.
7. **Freelance guide used "hizmet sözleşmesi" against its TBK meaning.** TBK 393's
   *hizmet sözleşmesi* is the dependent (employment) contract; the guide said "in a
   hizmet sözleşmesi the freelancer commits to a result". Now explains the terminology,
   that freelance work is usually eser (result) or vekâlet (effort), and that the actual
   relationship, not the label, decides. Also: the answer said written form is not
   required (TBK 12) while recommending an IP clause — but a transfer of economic rights
   must be written and list each right (FSEK 52), so that exception is now stated, and
   the guide says the `service` template has no IP article. Keys: `answer`, `s2.body`,
   `s3.body`, `faq.q1.answer`, `faq.q3.answer`.
8. **NDA guide** now says the template is one-way (Açıklayan / Alan Taraf), since it
   discusses mutual NDAs and then points at that template. Key `s2.body`.
9. TR disclaimer typo: "danışman önerilir" → "danışmanın önerilir".

No legal-guarantee wording, e-signature, petition or "coming soon" text was present
before or after (scanned).

**Findings NOT fixed here (outside this audit's edit scope):**

- **A — LIVE DEFECT, shipped copy.** `formRequirement.documentNote.written_mandatory`
  ("Bu türde yazılı şekil zorunludur; belge taraflarca imzalanmadıkça hüküm doğurmaz." /
  "Written form is mandatory for this type; the document has no effect until signed by
  the parties.") is printed next to the disclaimer on **every** employment document,
  preview and PDF. It is unconditional — contradicting İş K. 8/1 and the repo's own
  rule that this copy stays conditional — and "hüküm doğurmaz" asserts a validity
  consequence that 8/2's text does not state. `formRequirement.kinds.written_mandatory`'s
  second sentence ("…sözlü anlaşma bu türde yeterli değildir" / "an oral agreement is
  not sufficient for this type") is unconditional in the same way. Proposed direction:
  make both conditional ("Süresi bir yıl veya daha uzunsa ya da belirli süreliyse
  yazılı yapılmalıdır (İş K. m.8/2, m.11/1)"). Needs a `prompts`/copy run and both
  locales.
- **B — product-fact discrepancy, product decision.** The AI path *does* produce text
  for form-bound types: `TYPE_RULES.vehicle_sale` collects plate/chassis, `/draft` has
  no form-bound refusal, `formRequirement.kinds.notarized` itself says "you can use
  this text as preparation", and the PDF confirm dialog offers "Yine de indir". So
  "does not produce form-bound contracts" in `llms.txt` ("Ne YAPMAZ" and the guide-list
  line "ürün bu sözleşme türünü üretmez"), and in `CLAUDE.md`, is stronger than the
  code. The guides now say only what is true either way. Either the draft path should
  refuse these codes, or those surfaces should say "no template; warns".
- **C — new traffic to known live defects.** The lease guide's CTA goes to the landing
  demo, whose rental scenario seeds `deposit_amount`, so the demo prints the shipped
  `deposit` article (TBK 342 defect) and the `term` article (TBK 347/1 defect). The
  guides themselves say nothing about either, but they will send visitors to both.
  Raises the priority of the two `clause`-mode fixes already on the books.
- **D — `service` template name.** It is titled "Hizmet Sözleşmesi", which in TBK 393
  terms names the employment contract. Not wrong as a commercial label, but worth a
  note in `_oneriler/service` alongside the pending `independence` proposal.

**Next run.** Unchanged priority: the two rental live defects (TBK 342, 347/1 — still
`repo-asserted`, verify first), then finding A.

## 2026-09-24 — drafting flow written; deleted engine spec restored

Mode: `setup`. No contract text changed.

**Written.** `docs/legal/drafting-flow.md` — the procedure the notebook was missing:
how a stated need becomes a finished contract, in eight steps from the form gate to
delivery. It is a legal layer *over* the pipeline that already exists rather than a
parallel procedure, so every step names the file that implements it and the closing
table maps step → code in both directions. Two of its rows say **nothing**, and those
are the two the document exists for: the mandatory-provision scan (step 2) and the
legality half of self-review (step 6) have no code behind them anywhere.

**Restored.** `ai-contract-interview-engine.md` at the repo root — a 1208-line spec
added in `cb8a260` and deleted in `134eb0a`, a UI commit ("tipografi token'larını
cn'in birleştirmesinden koru, landing'i elden geçir"), i.e. collaterally. It was not
noticed because nothing breaks: the code merely cites it. But
`src/lib/contracts/interview/*` cites it **by section number** — `spec §7`, `§8`,
`§9`, `§11`, `§15`, `§16` — so every one of those references had been dangling since
that commit. Restored byte-identical with a provenance comment on top; the Turkish
text and the section numbering are deliberately untouched, because the numbering is
the contract between the document and the code. It is jurisdiction-agnostic (its §13
asks which country's law should govern and names no statute), so it does not overlap
with the drafting flow: it is the mechanism, the flow is the law.

**Dry-run.** Walked steps 0–7 against `rental`. The flow surfaces both defects already
on the books and **two gaps that were not**:

- `TYPE_RULES_TR.rental` tells the model *"Kira artış şartı Türkiye'de sık sorulan bir
  konudur"* — but there is **no `rent_increase` field in `registry.ts` and no
  `increase` article in `rental.ts`**. So the AI path cannot collect the fact that TBK
  344 turns on, and could not print it if it did. The prompt asks for something the
  data model has nowhere to put.
- The same rule says the residential/commercial distinction *"sonraki soruları
  değiştirir"*, and `property_type` is documented in the registry as the branching
  example — but `getFields` is `code ? REGISTRY[code] : UNTYPED`, a flat lookup with
  no state-dependent branch. Residential and commercial ask the identical thirteen
  fields.

Both added to `state.json` → `openItems`. Neither is fixed here: the first is a
registry field + a template article + a `section_keys` migration, and it should land
together with the pending `_oneriler/rental` proposals rather than ahead of them.

**Next run.** Unchanged from below: verify the lease rows in `statutes.md`
(TBK 339 ff., 342, 344, 347), then triage `_oneriler/rental.*.md` — now with
`drafting-flow.md` step 2 as the procedure for doing it.

## 2026-09-24 — notebook and gate set up

Mode: `setup`. No contract text changed.

**Why.** Legal knowledge in this repo was real and substantial but spread across
seven layers (see `README.md`) with nothing keeping them in sync, and the invariants
that hold the document together — first article `parties`, closing article
`final_provisions`, TR/EN parity, tokens resolving to declared fields — existed only
as comments. The `check-i18n` / `check-pdf` / `check-seo` family had no member for
contract text.

**Built.**

- `.claude/agents/contract-lawyer.md` + `/lawyer` command.
- This notebook: `README.md`, `statutes.md`, `playbook.md`, `clause-library.md`,
  `log.md`, `state.json`.
- `scripts/check-templates.mjs` + `npm run check:templates`. It reuses the loader from
  `export-templates.mjs` rather than parsing the `.ts` files a second way.

**Gate result.** Green against the four active templates as they stand — 4 templates,
tr/en parallel. Each assertion was then deliberately broken once and confirmed to
fail with a message naming the template, the locale and the article: first article
renamed, `{{ghostField}}` token, non-existent `labelKey`, a venue clause added to
`final_provisions` in both locales, and an article deleted from the EN array only.
The working tree was restored after each.

`npm run export:templates` regenerated `Hazır Şablonlar/` byte-identically,
confirming the new script shares the existing loader rather than reimplementing it.

**Invariant 1 checked against the database** (the one thing `check:templates` cannot
see, since `section_keys` lives in Postgres and is never copied into TypeScript).
One read-only query — `select code, section_keys, form_requirement from
contract_types` — and all four template codes match their article keys exactly, in
order. `form_requirement` is `written_mandatory` for `employment` and
`simple_written` for `rental`, `nda` and `service`, as expected.

**Found, not fixed.**

- **Two live defects in the lease template.** `deposit` says the deposit is paid
  directly to the landlord, where TBK 342 requires a blocked time-deposit account and
  caps it at three months' rent. `term` says either party may end the contract at
  expiry and sets thirty days' notice, where TBK 347/1 denies the landlord that
  ground and sets a fifteen-day floor for the tenant. Both are the failure mode this
  agent exists to catch: a clause that contradicts a mandatory provision is worse than
  no clause, because it misleads the party it appears to favour. Hand-written
  proposals for both already exist and are unapplied.
- **23 unapplied revision proposals** in `Hazır Şablonlar/_oneriler/`, dated
  2026-09-18 — rental 6, service 7, employment 5, nda 5. Seven of them propose
  articles that do not exist yet and therefore each need a `section_keys` migration.
- **No statute in `statutes.md` is verified.** Every row was seeded from the repo's
  own existing citations and starts at `repo-asserted`. Seeding is not verifying.

**Next run.** Verify the lease rows first (TBK 339 ff., 342, 344, 347) — they carry
both live defects and the largest block of pending proposals — then triage
`_oneriler/rental.*.md`.
