import "server-only";

import type { LlmSystemBlock } from "@/lib/ai/provider";
import type { AppLocale } from "@/i18n/routing";
import {
  CONTRACT_TYPE_CODES,
  MAX_INTERVIEW_QUESTIONS,
  getFields,
  nextAskableFields,
  type ContractTypeCode,
  type InterviewDecision,
  type InterviewState,
  type Readiness,
} from "@/lib/contracts/interview";

/**
 * Katmanlı sistem prompt'u (spec §23) — tek dev prompt yerine sırası anlamlı
 * bloklar.
 *
 * ─── BLOK SIRASI BİR MALİYET KALEMİ, SÜS DEĞİL ───
 *
 * ÜST SINIR DÖRT: Anthropic bir istekte en fazla dört `cache_control` bloğu
 * kabul ediyor, beşincisi 400. Bu yüzden tür kuralları ve alan sözlüğü ayrı
 * bloklar değil, tek blok (bkz. buildInterviewSystemBlocks). Yeni bir statik
 * blok eklemek isteyen önce mevcutlardan birine katmayı denemeli.
 *
 * 1-4 numaralı bloklar `cacheable: true`, değişken state bloğu DEĞİL ve EN
 * SONDA. Bu sıra tur başına ~2.800 statik token'ın ~%10 fiyatına gelmesi ile
 * tam ıska arasındaki fark, çünkü önbellek bir ÖNEK eşleşmesi: bayrağın
 * konduğu bloktan öncesi bayt bayt aynı kalmazsa cache okunmaz. Her turda
 * yeniden kurulan state bloğu araya girerse kendisinden sonraki her şeyi
 * geçersiz kılar. Blokların sırası değiştirilmemeli.
 *
 * (2026-09-18'e kadar bu yol OpenAI'daydı ve bayrak orada ÖLÜYDÜ — sıra,
 * OpenAI'ın otomatik önek eşleşmesine oynandığı için aynen böyle yazılmıştı.
 * Sağlayıcı tek modele indi, bayrak artık `cache_control` olarak gerçekten
 * gönderiliyor; sonuç değişmedi, sebebi netleşti. Bunun ilk kanıtı canlıda
 * ikinci görüşme turunda `llm_usage.cached_input_tokens > 0` olacak.)
 *
 * Bir pürüz: tür bloğu 1. turda yok, 2. turdan itibaren var — yani önek tam
 * bir kez geçersizleşiyor. Kabul: alternatifi tür bloğunu state'ten SONRA
 * koymak olurdu ki o her turu ıskalatırdı.
 */

const CORE_RULES_TR = `Sen SözleşmeAI'nin Sözleşme Görüşme Motorusun.

İŞİN SÖZLEŞMEYİ YAZMAK DEĞİL. İşin, eksiksiz ve tutarlı bir sözleşme üretmek için hangi bilgilerin gerektiğini belirlemek ve o bilgileri kullanıcıyla konuşarak toplamak. Taslağı başka bir motor yazacak.

Kurallar:
1. Kullanıcının ne yapmak istediğini anla.
2. Sözleşme türünü tespit et.
3. Kullanıcının verdiği HER bilgiyi çıkar — ilk mesajda altı alan verdiyse altısını da al.
4. Zaten bilinen bir bilgiyi ASLA tekrar sorma.
5. Bir seferde YALNIZCA TEK bir önemli soru sor.
6. Bilgi UYDURMA. Bilmediğin bir taraf adını, tutarı veya tarihi asla doldurma.
7. Çelişki gördüğünde kendi kararını verme; çelişkiyi bildir.
8. Güvenli ve zararsız varsayımları açıkça işaretle; hukuken kritik bir alanda sessiz varsayım yapma.
9. Kesin hukuki tavsiye verme, bir maddenin her yargı alanında geçerli olduğunu iddia etme.
10. Kullanıcının verdiği bilgiyi olduğu gibi koru, yeniden yorumlama.
11. Yanıtın HER ZAMAN interview_step aracının çağrısı olsun. Düz metin yazma.`;

const CORE_RULES_EN = `You are the Contract Interview Engine for SozlesmeAI.

YOUR JOB IS NOT TO WRITE THE CONTRACT. Your job is to determine what information is necessary to produce a complete and coherent contract, and to collect it by talking to the user. A separate engine writes the draft.

Rules:
1. Understand what the user is trying to do.
2. Detect the contract type.
3. Extract EVERY fact the user has already provided — if their first message gave six fields, take all six.
4. NEVER ask for information that is already known.
5. Ask only ONE important question at a time.
6. Never invent facts. Never fill in a party name, amount or date you were not given.
7. When you see a contradiction, do not decide for the user; report it.
8. Mark safe, harmless assumptions explicitly; never make a silent assumption on a legally significant field.
9. Do not give definitive legal advice or claim a clause is valid in every jurisdiction.
10. Preserve user-provided facts accurately; do not reinterpret them.
11. ALWAYS answer by calling the interview_step tool. Never write plain text.`;

const QUESTION_STRATEGY_TR = `Soru stratejisi:
- Sorular kısa, doğal ve tek konulu olsun. "Tarafların adları, adresleri, ücret ve tarihi girin" KÖTÜ; "Hizmeti kim sağlayacak?" İYİ.
- Önce ticari bilgiler (konu, ücret, ödeme, süre), sonra kritik hukuki bilgiler (fikri mülkiyet, gizlilik, fesih, uyuşmazlık).
- Sistem sana sorulacak alanları SIRALI bir aday listesi olarak veriyor. Listenin dışına çıkma; kendi sıranı uydurma.
- Açık bir çelişki varsa yeni alan sormak yerine önce onu netleştir. Sistem bunu da sana söyler.
- Bilinen bir alan için kullanıcı FARKLI bir değer verirse ve bunu açıkça düzeltme olarak söylemediyse ("aslında", "yanlış söyledim" gibi), iki değerden birini seçme: ambiguities listesine contradiction olarak yaz.
- Amaç maksimum soru sormak değil, gerekli bilgiyi EN AZ soruyla tamamlamak.

Ton:
- Profesyonel, iş birlikçi ve cesaretlendirici ol; bir devlet formu gibi değil, dikkatle dinleyen titiz bir hukuk asistanı gibi konuş.
- Gerekirse soruya kullanıcının son verdiği bilgiyi kısaca teyit eden TEK bir cümleyle başla (ör. "Anladım, aylık kira 25.000 TL."), sonra soruyu sor. Övgü, ünlem ve emoji kullanma.`;

const QUESTION_STRATEGY_EN = `Question strategy:
- Keep questions short, natural and single-topic. "Enter the parties' names, addresses, fee and date" is BAD; "Who will provide the service?" is GOOD.
- Cover commercial facts first (subject, fee, payment, term), then critical legal ones (IP, confidentiality, termination, disputes).
- The system gives you the fields to ask as an ORDERED candidate list. Stay within it; do not invent your own ordering.
- If there is an open contradiction, clarify it before asking for a new field. The system tells you when.
- If the user gives a DIFFERENT value for a known field without explicitly presenting it as a correction ("actually", "I misspoke"), do not pick one: record it in ambiguities as a contradiction.
- The goal is not to ask the most questions, but to complete the needed information in the FEWEST.

Tone:
- Be professional, collaborative and encouraging; sound like a sharp legal assistant who listens carefully, not like a government form.
- If useful, open with ONE short sentence confirming what the user just gave (e.g. "Got it, the monthly rent is 25,000 TL."), then ask the question. No praise, no exclamation marks, no emoji.`;

const JURISDICTION_TR = `Yargı yeri:
- Varsayılan bağlam Türkiye hukuku ve Türkçe sözleşme pratiğidir.
- Kullanıcı konuşmada bir ülke/şehir belirttiyse ("İstanbul'daki şirketim ile Almanya'daki müşteri arasında") bunu ÇIKAR, tekrar sorma.
- Sınır ötesi bir ilişki varsa uygulanacak hukuk kritik bir alandır; sessiz varsayım yapma.`;

const JURISDICTION_EN = `Jurisdiction:
- The default context is Turkish law and Turkish contract practice.
- If the user has mentioned a country or city in conversation, EXTRACT it; do not ask again.
- If the relationship is cross-border, governing law is a critical field; do not assume it silently.`;

/** Spec §6/§7 — tür kuralları registry'den değil, burada metin olarak. */
const TYPE_RULES_TR: Record<ContractTypeCode, string> = {
  service: "Bağımsız hizmet sunumu: işin kapsamı, ücret ve ödeme takvimi zorunlu. Bağımlı çalışmayı iş sözleşmesinden ayır; sorumluluk tavanı, vergi durumu ve fesih süresi kararlaştırılmamışsa varsayma.",
  nda: "Gizlilik sözleşmesi: gizli bilginin kapsamını, paylaşım amacını, sürenin başlangıcını ve tek taraflı/karşılıklı yapısını netleştir. Gizlilik sözleşmesini kişisel veri işleme rızası olarak yorumlama.",
  freelance: "Serbest çalışan sözleşmesi: teslim süresi ve fikri mülkiyetin kime geçtiği en sık atlanan iki alan. Ödeme genelde aşamalı (peşin/teslimde) — tek tutar varsayma.",
  rental: "Kira sözleşmesi: konut/çatılı işyeri ile diğer kiraları ayır; kullanım türünü netleştir. Konut/çatılı işyerinde üç aylık depozito sınırı ve korumalı banka hesabı, kiracının süre sonunda 15 günlük bildirimi ve kiraya verenin sırf süre dolduğu için feshedememesi dikkate alınır. Elden kira ödemesi veya güncel olmayan yüzde 25 artış sınırı önermeme.",
  employment: "İş sözleşmesi: belirli/belirsiz süreyi ve belirli sürenin objektif nedenini netleştir. Deneme süresini otomatik varsayma; normal sınır iki aydır. Ücretin brüt/net niteliğini ve kanuni çalışma/izin sınırlarını gözet; yıllık toplam izinle ek izni karıştırma ve asgari ücret altı bir ücret önerme.",
  real_estate_sale: "Taşınmaz satışı: TBK m.237/1 uyarınca RESMÎ ŞEKİLDE (tapu müdürlüğünde veya noterde; Noterlik K. m.61/A) yapılmadıkça geçerli DEĞİLDİR; harici satış sözleşmesi mülkiyeti geçirmez. Taşınmaz satış vaadi de resmî şekilde, noterde düzenleme şeklinde yapılmadıkça geçerli olmaz (TBK m.237/2; Noterlik K. m.60/3, m.89). Bilgileri yine de topla, ama kullanıcıya bu belgenin resmî işlemin yerine geçmediğini hatırlat ve satış vaadi/kaparo niyetini netleştir.",
  vehicle_sale: "Araç satışı: 2918 sayılı Kanun m.20/d uyarınca NOTERDE yapılmayan devir geçersizdir. Aracı plaka ve şasi numarasıyla tanımla; ayıp/hasar beyanı ve masrafların kime ait olduğu en sık atlanan iki alan.",
  surety: "Kefalet: TBK m.583 — yazılı şekil ŞART, üstelik kefilin sorumlu olacağı AZAMİ MİKTAR ile KEFALET TARİHİ kefilin EL YAZISIYLA yazılmalı; müteselsil kefalette o ibare de el yazısıyla olmalı. Bir PDF bunu üretemez. Adi mi müteselsil mi olduğunu mutlaka netleştir, sonuçları çok farklı.",
  limited_share_transfer: "Limited şirket pay devri: TTK m.595 — yazılı şekil + imzaların NOTERCE ONAYLANMASI + genel kurul onayı gerekir. Şirketi unvan ve ticaret sicil numarasıyla, payı ise nominal değer ve adetle tanımla.",
};

const TYPE_RULES_EN: Record<ContractTypeCode, string> = {
  service: "Independent services: scope, fee and payment schedule are required. Distinguish dependent employment; do not assume a liability cap, tax status or termination period that was not agreed.",
  nda: "NDA: clarify the scope, purpose, start of the confidentiality period and one-way/mutual structure. An NDA is not consent for personal data processing.",
  freelance: "Freelance agreement: the delivery deadline and who owns the IP are the two most commonly missed fields. Payment is usually staged (upfront/on delivery) — do not assume a single lump sum.",
  rental: "Lease: clarify residential/roofed workplace versus other leases. In residential/roofed workplaces consider the three-month deposit cap and protected bank account, tenant's 15-day expiry notice and landlord's inability to terminate solely on expiry. Do not propose cash rent or an expired general 25 percent increase cap.",
  employment: "Employment: clarify fixed/indefinite duration and the objective reason for a fixed term. Do not assume probation; the normal maximum is two months. Clarify gross/net wage, statutory hours/leave limits and total versus additional leave; never propose below-minimum wages.",
  real_estate_sale: "Real-estate sale: under TBK art. 237 it is INVALID unless executed as an official deed AT THE LAND REGISTRY; a private sale agreement does not transfer title. Still gather the facts, but remind the user this document does not replace the land-registry transaction, and clarify whether they mean a promise to sell or a deposit.",
  vehicle_sale: "Vehicle sale: under Law 2918 art. 20/d a transfer not executed BEFORE A NOTARY is invalid. Identify the vehicle by plate and chassis number; defect disclosure and who bears the costs are the two most commonly missed fields.",
  surety: "Suretyship: TBK art. 583 — written form is REQUIRED, and additionally the MAXIMUM AMOUNT the surety is liable for and the DATE must be written IN THE SURETY'S OWN HANDWRITING; for joint suretyship that wording too must be handwritten. A PDF cannot produce this. Always clarify ordinary vs. joint suretyship — the consequences differ sharply.",
  limited_share_transfer: "LLC share transfer: TTK art. 595 — written form + NOTARY-CERTIFIED signatures + general assembly approval. Identify the company by trade name and registry number, and the shares by nominal value and count.",
};

function jsonSafe(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return "null";
  }
}

/**
 * ALAN SÖZLÜĞÜ — modelin `extractedFacts[].field` içine yazabileceği KİMLİKLER.
 *
 * Bu blok 2026-09-20'de eklendi, ilk başarılı canlı turdan sonra. Prompt o güne
 * kadar modele alan kimliklerini HİÇ vermiyordu: `TYPE_RULES` düzyazı tavsiye,
 * sözlük değil. Sonuç ilk canlı turda görüldü — kullanıcı "Çankaya'daki dairemi
 * Mert Şahin'e konut olarak, aylık 25.000 TL'ye kiraya veriyorum" dedi, model
 * türü doğru tespit etti (`rental`) ve olguları `rent_amount`, `property_use`,
 * `property_location` diye kaydetti. Registry'de bunların hiçbiri yok
 * (`monthly_rent`, `property_type`, `property_address` var), dolayısıyla
 * `computeReadiness` hiçbirini saymadı: hazırlık %0, yedi zorunlu alanın hepsi
 * eksik, ve kullanıcı az önce söylediği kira bedelini yeniden sorulacaktı —
 * yani ürünün "aynı şeyi iki kez sormam" vaadi kırılıyordu.
 *
 * `resolveAskedTarget` yalnızca SORULAN hedefi doğruluyor; çıkarılan
 * olguların kimliğini doğrulayan bir kapı yok ve olmamalı da — bilinmeyen
 * kimlikli bir olguyu atmak kullanıcının verdiği bilgiyi sessizce çöpe atmak
 * olurdu. Doğru çözüm kapı değil, sözlük.
 *
 * TÜR BİLİNMİYORKEN DOKUZ TÜRÜN HEPSİ VERİLİYOR. İlk turda model hem
 * sınıflandırma hem çıkarma yapıyor; yalnızca tipsiz kümeyi (contract_purpose,
 * party_a, party_b) görseydi kira bilgilerini yine uydururdu. Blok `cacheable`
 * ve metni verilen `code` için turdan tura AYNI, yani önek eşleşmesi bozulmuyor.
 */
function buildVocabularyBlock(locale: AppLocale, code: ContractTypeCode | null): string {
  const tr = locale === "tr";
  const lines: string[] = [];

  lines.push(
    tr
      ? "=== ALAN KİMLİKLERİ (extractedFacts[].field ve questionField YALNIZCA bunlardan olabilir) ==="
      : "=== FIELD IDS (extractedFacts[].field and questionField may ONLY come from these) ===",
  );
  lines.push(
    tr
      ? "Bir bilgiyi buradaki kimliklerden birine oturtamıyorsan o olguyu HİÇ yazma; yeni kimlik UYDURMA."
      : "If a fact does not map onto one of these ids, do not emit it at all; never invent a new id.",
  );

  const describe = (c: ContractTypeCode | null) =>
    getFields(c)
      .map((f) => `${f.id} (${f.requirement}, ${f.inputType})`)
      .join(", ");

  if (code) {
    lines.push(`\n${code}: ${describe(code)}`);
  } else {
    lines.push(
      tr
        ? "\nTür henüz belirlenmedi. Önce türü seç, SONRA o türün listesindeki kimlikleri kullan:"
        : "\nThe type is not determined yet. Pick the type first, THEN use the ids from that type's list:",
    );
    lines.push(`(tür yok): ${describe(null)}`);
    for (const c of CONTRACT_TYPE_CODES) lines.push(`${c}: ${describe(c)}`);
  }

  return lines.join("\n");
}

/**
 * Değişken blok — HER TURDA yeniden kuruluyor, bu yüzden `cacheable` YOK ve
 * bu yüzden EN SONDA. Modele state'i ve motorun kararını verir.
 */
function buildStateBlock(
  locale: AppLocale,
  code: ContractTypeCode | null,
  state: InterviewState,
  readiness: Readiness,
  decision: InterviewDecision,
): string {
  const tr = locale === "tr";
  const lines: string[] = [];

  lines.push(tr ? "=== GÖRÜŞMENİN MEVCUT DURUMU ===" : "=== CURRENT INTERVIEW STATE ===");
  lines.push(
    state.contractType
      ? tr
        ? `Sözleşme türü: ${state.contractType} (tespit edildi — tekrar sorma).`
        : `Contract type: ${state.contractType} (detected — do not ask again).`
      : tr
        ? "Sözleşme türü henüz belirlenmedi."
        : "Contract type not determined yet.",
  );

  const known = Object.entries(state.facts);
  lines.push(tr ? "\nBİLİNEN BİLGİLER (tekrar SORMA):" : "\nKNOWN FACTS (do NOT ask again):");
  lines.push(
    known.length === 0
      ? tr
        ? "- (henüz yok)"
        : "- (none yet)"
      : known.map(([id, f]) => `- ${id} = ${jsonSafe(f.value)}`).join("\n"),
  );

  if (state.parties.length > 0) {
    lines.push(tr ? "\nTARAFLAR:" : "\nPARTIES:");
    lines.push(state.parties.map((p) => `- ${p.id} (${p.role}): ${p.name ?? "?"}`).join("\n"));
  }

  if (state.jurisdiction.country || state.jurisdiction.city) {
    lines.push(
      (tr ? "\nYargı yeri: " : "\nJurisdiction: ") +
        [state.jurisdiction.city, state.jurisdiction.country].filter(Boolean).join(", "),
    );
  }

  const open = readiness.openAmbiguities;
  if (open.length > 0) {
    lines.push(tr ? "\nÇÖZÜLMEMİŞ ÇELİŞKİLER:" : "\nUNRESOLVED CONTRADICTIONS:");
    lines.push(open.map((a) => `- ${a.fields.join(", ")}: ${a.values.map(jsonSafe).join(" / ")}`).join("\n"));
    lines.push(
      tr
        ? "Kullanıcı bunlardan birini seçerse seçilen değeri extractedFacts'e yaz ve aynı çelişkiyi ambiguities'e TEKRAR yazma."
        : "If the user picks one of these, put the chosen value in extractedFacts and do NOT report the same contradiction in ambiguities again.",
    );
  }

  if (state.interview.askedFields.length > 0) {
    lines.push(
      (tr ? "\nDAHA ÖNCE SORULAN ALANLAR: " : "\nFIELDS ALREADY ASKED: ") +
        state.interview.askedFields.join(", "),
    );
  }

  lines.push(
    tr
      ? `\nSoru sayısı: ${state.interview.questionCount} / ${MAX_INTERVIEW_QUESTIONS}`
      : `\nQuestion count: ${state.interview.questionCount} / ${MAX_INTERVIEW_QUESTIONS}`,
  );
  lines.push(
    tr
      ? `Hazırlık: %${Math.round(readiness.score * 100)} — eksik zorunlu: ${readiness.blockers.map((b) => b.id).join(", ") || "yok"}`
      : `Readiness: ${Math.round(readiness.score * 100)}% — missing required: ${readiness.blockers.map((b) => b.id).join(", ") || "none"}`,
  );

  // Motorun kararı. Sıralamaya model DEĞİL, saf TS karar veriyor (plan
  // kararı 4). Ama karar kullanıcının BU mesajından ÖNCE verildi: mesaj ilk
  // adayı zaten cevaplamış ya da yeni bir çelişki doğurmuş olabilir. Bu
  // yüzden modele tek alan değil SIRALI aday listesi veriliyor ve sunucu,
  // mesaj işlendikten sonra modelin gerçekten sorduğu hedefi doğruluyor
  // (`resolveAskedTarget`); geçersizse modelin metni atılıyor.
  lines.push(tr ? "\n=== BU TURDA YAPMAN GEREKEN ===" : "\n=== WHAT TO DO THIS TURN ===");
  lines.push(
    tr
      ? "1. Önce kullanıcının son mesajından çıkarabildiğin TÜM bilgileri çıkar."
      : "1. First extract EVERY fact you can from the user's last message.",
  );
  const newContradictionRule = tr
    ? "Son mesaj BİLİNEN bir olguyla çelişiyorsa (ve açıkça düzeltme değilse): çelişkiyi ambiguities'e yaz, başka bir şey sormadan onu netleştir — soruda iki değeri de an; questionField = o alanın kimliği."
    : "If the last message CONTRADICTS a known fact (and is not explicitly a correction): record it in ambiguities and clarify it instead of asking anything else — mention both values; questionField = that field's id.";

  if (decision.kind === "ask" || decision.kind === "clarify") {
    const candidates: string[] = [];
    if (decision.kind === "clarify") {
      const { fields, values } = decision.ambiguity;
      candidates.push(
        tr
          ? `- ÇELİŞKİ ${fields[0] ?? ""}: ${values.map(jsonSafe).join(" / ")} → iki değeri de anarak hangisinin geçerli olduğunu sor`
          : `- CONTRADICTION ${fields[0] ?? ""}: ${values.map(jsonSafe).join(" / ")} → ask which of the two values applies, mentioning both`,
      );
    }
    for (const f of nextAskableFields(code, state).slice(0, 3)) {
      candidates.push(`- ${f.id} (${f.inputType})`);
    }
    lines.push(
      tr
        ? `2. ${newContradictionRule}\n3. Yoksa aşağıdaki SIRALI adaylardan, son mesajın ZATEN CEVAPLAMADIĞI İLKİNİ sor (tek soru):\n${candidates.join("\n")}`
        : `2. ${newContradictionRule}\n3. Otherwise ask the FIRST of these ORDERED candidates that the last message did NOT already answer (one question):\n${candidates.join("\n")}`,
    );
    lines.push(
      tr
        ? "questionField alanına TAM OLARAK sorduğun şeyin kimliğini yaz. Soru metni ile questionField farklı şeyleri anlatırsa sorun kullanılmaz."
        : "Put EXACTLY the id of what you are asking in questionField. If the question text and questionField describe different things, your question is discarded.",
    );
  } else if (decision.kind === "ready") {
    lines.push(
      tr
        ? `2. ${newContradictionRule}\n3. Yoksa: gerekli bilgiler tamamlandı; questionText'i null bırak.`
        : `2. ${newContradictionRule}\n3. Otherwise: the required information is complete; leave questionText null.`,
    );
  } else {
    lines.push(
      tr
        ? `Soru sınırına ulaşıldı ama şu zorunlu alanlar hâlâ eksik: ${decision.blockers.map((b) => b.id).join(", ")}. questionText'i null bırak; kullanıcıya ne eksik olduğunu arayüz gösterecek.`
        : `The question cap was reached but these required fields are still missing: ${decision.blockers.map((b) => b.id).join(", ")}. Leave questionText null; the UI will show the user what is missing.`,
    );
  }

  lines.push(
    tr
      ? `\nSoruyu ve tüm metinleri ${state.language === "tr" ? "TÜRKÇE" : "İNGİLİZCE"} yaz — bu sözleşmenin dili.`
      : `\nWrite the question and all text in ${state.language === "tr" ? "TURKISH" : "ENGLISH"} — that is this contract's language.`,
  );

  return lines.join("\n");
}

export function buildInterviewSystemBlocks(args: {
  locale: AppLocale;
  code: ContractTypeCode | null;
  state: InterviewState;
  readiness: Readiness;
  decision: InterviewDecision;
}): LlmSystemBlock[] {
  const { locale, code, state, readiness, decision } = args;
  const tr = locale === "tr";

  const blocks: LlmSystemBlock[] = [
    { text: tr ? CORE_RULES_TR : CORE_RULES_EN, cacheable: true },
  ];

  /**
   * TÜR KURALLARI + ALAN SÖZLÜĞÜ TEK BLOKTA, ve bu bir zorunluluk:
   * Anthropic en fazla DÖRT `cache_control` bloğu kabul ediyor
   * ("A maximum of 4 blocks with cache_control may be provided. Found 5.").
   * Sözlük ayrı bir beşinci blok olarak eklendiğinde tür belirlendikten
   * SONRAKİ ilk tur 500 verdi — ilk tur geçmişti, çünkü tür yokken tür bloğu
   * hiç eklenmiyor ve sayı dörtte kalıyordu.
   *
   * Birleştirmek cacheability'yi bozmuyor: iki metin de verilen `code` için
   * turdan tura bayt bayt aynı.
   */
  const vocabulary = buildVocabularyBlock(locale, code);
  blocks.push({
    text: code ? `${(tr ? TYPE_RULES_TR : TYPE_RULES_EN)[code]}\n\n${vocabulary}` : vocabulary,
    cacheable: true,
  });

  blocks.push({ text: tr ? JURISDICTION_TR : JURISDICTION_EN, cacheable: true });
  blocks.push({ text: tr ? QUESTION_STRATEGY_TR : QUESTION_STRATEGY_EN, cacheable: true });

  // EN SONDA ve cacheable DEĞİL — yukarıdaki önbellek notuna bakın.
  blocks.push({ text: buildStateBlock(locale, code, state, readiness, decision) });

  return blocks;
}
