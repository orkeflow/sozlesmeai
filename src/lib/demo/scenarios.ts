import type { useTranslations } from "next-intl";

import type { AppLocale } from "@/i18n/routing";
import type { ContractTypeCode } from "@/lib/contracts/interview";

import { nextMonthStart } from "./template-samples";

/**
 * Landing demosunun YZ yolundaki iki senaryo — SAF VERİ.
 *
 * Neden senaryolu: demo oturumsuz ve anonim, projede istek hızı sınırı yok
 * (CLAUDE.md "Açık işler") ve her ziyaretçiye gerçek bir opus taslağı yazmak
 * sınırsız sağlayıcı maliyeti demek. Buradaki metin, ziyaretçinin ürünün ne
 * ürettiğini görmesine yeter; gerçek üründe her sözleşme baştan yazılır ve
 * bölüm metni bunu açıkça söyler (`demo.note`).
 *
 * Görüşmenin KARAR VEREN yarısı senaryolu DEĞİL: soru sırası, hazırlık
 * yüzdesi ve "aynı şeyi iki kez sorma" kilidi gerçek motordan geliyor
 * (`src/lib/contracts/interview/engine.ts` — saf, istemcide çalışır).
 * Senaryolar motor GERÇEKTEN tamamlanacak biçimde kuruldu: sorulan dört alan
 * dışındaki bütün `required` + `recommended` alanlar baştan dolu, böylece son
 * cevapta `computeReadiness().requiredComplete` gerçekten true olur ve çubuk
 * %100'e uydurmadan ulaşır. `interview/registry.ts`e alan eklenirse buradaki
 * tohumlar da güncellenmeli; yoksa demo senaryo dışı bir soru sorar —
 * kırılmaz, `guided.question` kalıbı devreye girer.
 *
 * Madde metinleri `messages/*.json`'da DEĞİL: bu arayüz kopyası değil BELGE
 * İÇERİĞİ. Aynı gerekçe şablonların `content` alanı ve `lib/ai/prompts.ts`teki
 * `RULES_TR`/`RULES_EN` için de yazılı.
 */

/**
 * `messages/*.json` → `demo` altındaki TAM yol. Namespace'e daraltıldı;
 * gerekçe `src/lib/contracts/templates/types.ts`teki `MessageKey` yorumunun
 * aynısı (kök anahtar birleşimi TS2590 veriyor). Anahtarlar `.map` içinde
 * şablon literaliyle KURULMAZ, tam yol olarak saklanır.
 */
export type DemoMessageKey = Parameters<ReturnType<typeof useTranslations<"demo">>>[0];

export type DemoScenarioId = "service" | "rental" | "employment" | "nda";

/** Görüşme state'ine yazılacak olgu. Değer belgeye girdiği için locale başına. */
export type DemoFact = { field: string; value: string };

/**
 * `TemplateArticle` DEĞİL, çünkü o `titleKey` taşıyor ve başlığını
 * `dashboard.templates` namespace'inden çözüyor. Demo başlıkları o namespace'e
 * ait değil ve gövdeyle birlikte belge metni sayıldığı için burada düz metin
 * olarak duruyor. `{{token}}` sözleşmesi ise birebir aynı.
 */
export type DemoArticle = { key: string; title: string; body: string };

export type DemoScenario = {
  id: DemoScenarioId;
  /** Motorun alan kümesini bu belirliyor (`getFields`). */
  contractTypeCode: ContractTypeCode;
  labelKey: DemoMessageKey;
  /** Çipe basınca metin kutusuna yazılan örnek açılış mesajı. */
  promptKey: DemoMessageKey;
  title: Record<AppLocale, string>;
  /** "İlk mesajından çıkarıldı" diye gösterilenler. */
  extracted: Record<AppLocale, readonly DemoFact[]>;
  /** "Varsayılan olarak eklendi" diye gösterilenler — ürünün `assumptions` kavramı. */
  defaults: Record<AppLocale, readonly DemoFact[]>;
  /**
   * Ziyaretçiye sorulan alanların örnek değerleri. YALNIZCA amaç ekranındaki
   * örnek belgeyi doldurur; görüşme tohumuna girmez, yoksa sorular atlanırdı.
   */
  sample: (today: Date) => readonly DemoFact[];
  /** alan kimliği → soru metninin TAM yolu. Eksikse `guided.question` kalıbı. */
  questionKeys: Readonly<Record<string, DemoMessageKey>>;
  articles: Record<AppLocale, readonly DemoArticle[]>;
};

const SERVICE: DemoScenario = {
  id: "service",
  contractTypeCode: "service",
  labelKey: "ai.examples.service.label",
  promptKey: "ai.examples.service.text",
  title: {
    tr: "Hizmet Sözleşmesi",
  },
  extracted: {
    tr: [
      { field: "provider", value: "Deniz Yılmaz" },
      { field: "client", value: "Meridyen Mimarlık Ltd. Şti." },
      {
        field: "service_description",
        value:
          "Şirketin kurumsal web sitesinin bakımı, güvenlik güncellemelerinin uygulanması, içerik güncellemeleri ve aylık performans raporu hazırlanması.",
      },
    ],
  },
  defaults: {
    tr: [
      // `start_date` burada VARSAYILAN olarak duruyor, soru olarak değil: motor
      // zorunlular tamamlanır tamamlanmaz "ready" döndüğü için (engine.ts
      // `decideNextStep` önce `requiredComplete`e bakar) önerilen bir alan asla
      // sorulmaz. Tohumlanmasaydı hazırlık %96'da kalır ve belgeye
      // "[Başlangıç tarihi girilmedi]" yer tutucusu düşerdi.
      { field: "start_date", value: "İmza tarihi" },
      { field: "termination_notice", value: "30 gün" },
      { field: "liability_cap", value: "sözleşme kapsamında ödenen toplam bedel" },
      { field: "confidentiality", value: "Evet" },
      { field: "governing_law", value: "Türk hukuku" },
    ],
  },
  sample: () => [
    { field: "price", value: "18.000 TL" },
    { field: "payment_terms", value: "Aylık" },
    { field: "term_duration", value: "1 yıl" },
  ],
  questionKeys: {
    provider: "ai.questions.service.provider",
    client: "ai.questions.service.client",
    price: "ai.questions.service.price",
    payment_terms: "ai.questions.service.paymentTerms",
    term_duration: "ai.questions.service.termDuration",
  },
  articles: {
    tr: [
      {
        key: "parties",
        title: "Taraflar",
        body: "Hizmet Veren: {{provider}}\nHizmet Alan: {{client}}",
      },
      {
        key: "scope",
        title: "Hizmetin Konusu",
        body:
          "Hizmet Veren, Hizmet Alan'a aşağıda tanımlanan hizmeti sunmayı taahhüt eder.\n\n" +
          "{{service_description}}\n\n" +
          "Kapsam dışında kalan talepler, tarafların yazılı mutabakatıyla ayrıca ücretlendirilir. Hizmet Veren hizmeti mesleki özen yükümlülüğüne uygun biçimde yürütür.",
      },
      {
        key: "payment",
        title: "Bedel ve Ödeme",
        body:
          "Hizmet bedeli {{price}} olarak kararlaştırılmıştır. Ödeme şartları: {{payment_terms}}.\n\n" +
          "Temerrüt hâlinde uygulanabilir kanuni bildirim ve süre verme koşulları yerine getirilir. Vergi ve vade ayrıntıları taraflarca ayrıca netleştirilir.",
      },
      {
        key: "term",
        title: "Süre",
        body:
          "Sözleşme, tarafların imza tarihinde yürürlüğe girer ve {{term_duration}} süreyle geçerlidir. " +
          "Sürenin bitiminden en az otuz gün önce taraflardan biri aksini yazılı olarak bildirmedikçe sözleşme aynı süreyle kendiliğinden yenilenir.",
      },
      {
        key: "termination",
        title: "Fesih",
        body:
          "Kararlaştırılan olağan fesih bildirimi: {{termination_notice}}. İlişkinin niteliğine göre kanuni sona erdirme ve hesaplaşma hükümleri saklıdır. Eser tamamlanmadan fesihte yapılan kısmın karşılığı ve yüklenicinin zararları; vekâlette uygun olmayan zamanda sona erdirmenin zararları dikkate alınır.\n\n" +
          "İhlal hâlinde uygulanabilir kanuni bildirim ve süre verme koşulları yerine getirilir.",
      },
      {
        key: "liability",
        title: "Sorumluluk",
        body:
          "Hizmet Alan gerekli bilgi, belge ve erişimleri sağlar. Sorumluluk kusur, nedensellik bağı ve kanuni hükümler dikkate alınarak belirlenir.\n\n" +
          "Kararlaştırılan sorumluluk tavanı: {{liability_cap}}. Bu sınır kast veya ağır kusurdan doğan sorumluluğa ve kanunen sınırlandırılamayan sorumluluklara uygulanmaz. Bir eser üretilirse bedelin ödenmesi tek başına mali hak devri değildir; devir veya kullanım izni yazılı olarak ve haklar ayrı ayrı belirtilerek düzenlenir.",
      },
      {
        key: "confidentiality",
        title: "Gizlilik",
        body:
          "Taraflar, sözleşme süresince ve sona ermesinden sonra da bu ilişki nedeniyle öğrendikleri ticari sır niteliğindeki bilgileri üçüncü kişilerle paylaşmamayı ve sözleşmenin amacı dışında kullanmamayı taahhüt eder.\n\n" +
          "Kamuya açık bilgiler ile hukuken açıklanması zorunlu olan bilgiler bu yükümlülüğün dışındadır.",
      },
      {
        key: "final_provisions",
        title: "Son Hükümler",
        body:
          "İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda {{governing_law}} uygulanır.",
      },
    ],
  },
};

const RENTAL: DemoScenario = {
  id: "rental",
  contractTypeCode: "rental",
  labelKey: "ai.examples.rental.label",
  promptKey: "ai.examples.rental.text",
  title: {
    tr: "Kira Sözleşmesi",
  },
  extracted: {
    tr: [
      { field: "landlord", value: "Ayşe Korkmaz" },
      { field: "tenant", value: "Mert Şahin" },
      {
        field: "property_address",
        value: "Bahçelievler Mah. Çınar Sok. No: 14/5, Çankaya / Ankara",
      },
      { field: "property_type", value: "Konut" },
    ],
  },
  defaults: {
    tr: [
      { field: "payment_day", value: "5" },
      // Hizmet senaryosundaki `start_date` ile aynı gerekçe: önerilen bir alan
      // zorunlular bittikten sonra sorulmaz, tohumlanmazsa depozito maddesine
      // yer tutucu düşerdi.
      { field: "deposit_amount", value: "iki aylık kira bedeli" },
      {
        field: "utilities_responsibility",
        value: "Aidat, elektrik, su ve doğal gaz Kiracı'ya aittir.",
      },
      {
        field: "maintenance_responsibility",
        value: "Olağan bakım Kiracı'ya, yapısal onarımlar Kiraya Veren'e aittir.",
      },
      { field: "termination_notice", value: "Kanuni fesih ve tahliye koşulları uygulanır" },
    ],
  },
  sample: (today) => [
    { field: "monthly_rent", value: "24.500 TL" },
    { field: "lease_start", value: nextMonthStart(today) },
    { field: "lease_duration", value: "1 yıl" },
  ],
  questionKeys: {
    landlord: "ai.questions.rental.landlord",
    tenant: "ai.questions.rental.tenant",
    monthly_rent: "ai.questions.rental.monthlyRent",
    lease_start: "ai.questions.rental.leaseStart",
    lease_duration: "ai.questions.rental.leaseDuration",
  },
  articles: {
    tr: [
      {
        key: "parties",
        title: "Taraflar",
        body: "Kiraya Veren: {{landlord}}\nKiracı: {{tenant}}",
      },
      {
        key: "subject",
        title: "Sözleşmenin Konusu",
        body:
          "Sözleşmenin konusu, aşağıda belirtilen taşınmazın Kiracı'ya kiralanmasıdır.\n\n" +
          "Taşınmazın adresi: {{property_address}}\nTaşınmazın niteliği: {{property_type}}\n\n" +
          "Taşınmaz, Kiracı'ya kullanıma elverişli durumda teslim edilir. Teslim sırasında düzenlenen tutanak sözleşmenin eki sayılır.",
      },
      {
        key: "rent",
        title: "Kira Bedeli",
        body:
          "Aylık kira bedeli {{monthly_rent}} olarak kararlaştırılmıştır. Kira bedeli her ayın {{payment_day}}. günü Kiraya Veren'in bildireceği banka hesabına ödenir.\n\n" +
          "Yenilenen kira dönemlerinde kira bedelinin artırılmasına ilişkin olarak Türk Borçlar Kanunu'nun konut ve çatılı işyeri kiralarına ilişkin hükümleri uygulanır.",
      },
      {
        key: "deposit",
        title: "Depozito",
        body:
          "Güvence tutarı {{deposit_amount}} olarak kararlaştırılmıştır ve üç aylık kirayı aşamaz. Para, Kiraya Veren'in onayı olmadan çekilemeyecek vadeli tasarruf hesabına yatırılır.\n\n" +
          "Banka güvenceyi tarafların birlikte rızası, kesinleşmiş icra takibi veya kesinleşmiş mahkeme kararı üzerine geri verir. Kiraya Veren, sona ermeden sonraki üç ay içinde dava veya takip başlattığını bankaya yazılı bildirmezse banka Kiracı'nın talebiyle güvenceyi iade eder. Tek taraflı mahsup yapılamaz.",
      },
      {
        key: "term",
        title: "Kira Süresi",
        body:
          "Kira süresi {{lease_start}} tarihinde başlar ve {{lease_duration}} sürelidir. Kiracı sürenin bitiminden en az on beş gün önce yazılı bildirimde bulunmazsa sözleşme bir yıl uzar. Kiraya Veren yalnız süre dolduğu için sözleşmeyi sona erdiremez; kanuni istisnalar saklıdır.",
      },
      {
        key: "obligations",
        title: "Kiracının Yükümlülükleri",
        body:
          "Kiracı taşınmazı sözleşmede öngörülen amaç dışında kullanamaz; Kiraya Veren'in yazılı izni olmadıkça taşınmazı bir başkasına devredemez veya alt kiraya veremez.\n\n" +
          "Kiracı, taşınmazı özenle kullanmak ve komşuluk hukukuna uygun davranmakla yükümlüdür.",
      },
      {
        key: "utilities",
        title: "Giderler, Bakım ve Onarım",
        body:
          "Aidat ve abonelik giderleri: {{utilities_responsibility}}\n\n" +
          "Bakım ve onarım: {{maintenance_responsibility}}",
      },
      {
        key: "termination",
        title: "Fesih ve Teslim",
        body:
          "{{termination_notice}}. Kira veya yan gider temerrüdünde yazılı bildirimle en az otuz gün süre ve fesih ihtarı verilir. Süre bildirimi izleyen gün başlar. Tahliye kanuni başvuru yollarıyla gerçekleştirilir.\n\n" +
          "Sözleşmenin sona ermesi hâlinde taşınmaz, teslim alındığı durumda Kiraya Veren'e geri verilir; olağan kullanımdan doğan eskime Kiracı'dan istenemez.",
      },
      {
        key: "final_provisions",
        title: "Son Hükümler",
        body:
          "İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.",
      },
    ],
  },
};

const EMPLOYMENT: DemoScenario = {
  id: "employment", contractTypeCode: "employment", labelKey: "ai.examples.employment.label", promptKey: "ai.examples.employment.text",
  title: { tr: "İş Sözleşmesi" }, extracted: { tr: [] },
  sample: (today) => [
    { field: "employer", value: "Meridyen Mimarlık Ltd. Şti." },
    { field: "employee", value: "Selin Aydın" },
    { field: "position_title", value: "Proje Mimarı" },
    { field: "start_date", value: nextMonthStart(today) },
    { field: "salary", value: "68.000 TL" },
    { field: "employment_duration", value: "Belirsiz süreli" },
    { field: "working_hours", value: "Haftada 45 saat" },
  ],
  questionKeys: {
    employer: "ai.questions.employment.employer",
    employee: "ai.questions.employment.employee",
    position_title: "ai.questions.employment.positionTitle",
    start_date: "ai.questions.employment.startDate",
    salary: "ai.questions.employment.salary",
    employment_duration: "ai.questions.employment.employmentDuration",
    working_hours: "ai.questions.employment.workingHours",
  },
  defaults: { tr: [
    { field: "workplace_address", value: "Çankaya / Ankara" }, { field: "probation_period", value: "Deneme süresi kararlaştırılmamıştır" },
    { field: "annual_leave", value: "Kanuni süreler uygulanır" }, { field: "confidentiality", value: "Evet" },
    { field: "termination_notice", value: "Kanuni bildirim süreleri" },
  ] },
  articles: { tr: [
    { key: "parties", title: "Taraflar", body: "İşveren: {{employer}}\nÇalışan: {{employee}}" },
    { key: "position", title: "Görev ve Çalışma Yeri", body: "Çalışan, {{position_title}} görevinde {{workplace_address}} adresinde çalışacaktır. Çalışma düzeni: {{working_hours}}. Kanuni süre, dinlenme ve fazla çalışma sınırları korunur; fazla çalışma yüzde elli, fazla sürelerle çalışma yüzde yirmi beş zamlı ödenir. Serbest zaman Çalışan'ın talebine bağlıdır. Esaslı çalışma koşulu değişikliği yazılı bildirilir; altı iş günü içinde yazılı kabul edilmeyen değişiklik Çalışan'ı bağlamaz." },
    { key: "term", title: "Başlangıç ve Süre", body: "İşe başlama tarihi {{start_date}} olarak belirlenmiştir. Sözleşmenin süresi: {{employment_duration}}. Deneme süresi: {{probation_period}}." },
    { key: "salary", title: "Ücret", body: "Aylık brüt ücret {{salary}} olarak belirlenmiştir. Ödeme ve kesintiler yürürlükteki mevzuata göre uygulanır." },
    { key: "leave", title: "İzin ve Fesih", body: "Yıllık izin: {{annual_leave}}. Kıdem, yaş ve işin niteliğine göre kanuni asgari süreler korunur. Fesih bildirim süresi: {{termination_notice}}. Haklı fesih ve uygulanabilir iş güvencesi koşulları saklıdır." },
  ] },
};
const NDA: DemoScenario = {
  id: "nda", contractTypeCode: "nda", labelKey: "ai.examples.nda.label", promptKey: "ai.examples.nda.text",
  title: { tr: "Gizlilik Sözleşmesi" }, extracted: { tr: [] },
  sample: () => [
    { field: "disclosing_party", value: "Meridyen Mimarlık Ltd. Şti." },
    { field: "receiving_party", value: "Deniz Yılmaz" },
    { field: "purpose", value: "Bir konut projesinin dijital altyapısı konusunda olası iş birliğinin değerlendirilmesi" },
    { field: "confidential_scope", value: "Proje çizimleri, maliyet tabloları, müşteri listeleri ve yayımlanmamış görsel malzeme" },
    { field: "term_duration", value: "3 yıl" },
  ],
  questionKeys: {
    disclosing_party: "ai.questions.nda.disclosingParty",
    receiving_party: "ai.questions.nda.receivingParty",
    purpose: "ai.questions.nda.purpose",
    confidential_scope: "ai.questions.nda.confidentialScope",
    term_duration: "ai.questions.nda.termDuration",
  },
  defaults: { tr: [
    { field: "mutual", value: "Hayır" }, { field: "exceptions", value: "Kamuya açık ve bağımsız olarak geliştirilen bilgiler" },
    { field: "remedies", value: "Kanuni haklar saklıdır" }, { field: "governing_law", value: "Türk hukuku" },
  ] },
  articles: { tr: [
    { key: "parties", title: "Taraflar", body: "Bilgiyi açıklayan: {{disclosing_party}}\nBilgiyi alan: {{receiving_party}}" },
    { key: "purpose", title: "Amaç ve Kapsam", body: "Bilgi paylaşımının amacı: {{purpose}}. Gizli bilgi kapsamı: {{confidential_scope}}." },
    { key: "confidentiality", title: "Gizliliğin Korunması", body: "Bilgiyi alan, gizli bilgileri yalnızca belirtilen amaç için kullanır ve hukuki gerekçe olmadan üçüncü kişilerle paylaşmaz. İstisnalar: {{exceptions}}; önceden hukuka uygun bilinen ve üçüncü kişiden hukuka uygun edinilen bilgiler. Kanuni açıklamalar gerekli kapsamla sınırlı tutulur; bildirim hukuken yasaksa ön bildirim aranmaz. Bu sözleşme kişisel veri işleme rızası, aydınlatma veya yurt dışı aktarım güvencesi yerine geçmez. Amaç sona erdiğinde bilgiler iade edilir veya güvenli biçimde silinir; kanunen saklanması gerekli kayıtlar sınırlı erişimle korunur." },
    { key: "term", title: "Süre", body: "Gizlilik yükümlülüğü {{term_duration}} boyunca devam eder." },
    { key: "final_provisions", title: "Son Hükümler", body: "Uygulanacak hukuk: {{governing_law}}. İhlal durumunda {{remedies}}." },
  ] },
};
export const DEMO_SCENARIOS: readonly DemoScenario[] = [SERVICE, RENTAL, EMPLOYMENT, NDA];

/**
 * SERBEST METİNDEN senaryo seçimi. Örnek çipiyle gelindiğinde bu hiç
 * çağrılmaz — panel seçilen senaryonun kimliğini taşır — çünkü tahmin etmeye
 * gerek yokken tahmin etmek bir kez yanlış çalıştı: İngilizce kira örneğinde
 * "lease"/"rent" kelimelerinin hiçbiri geçmiyordu.
 *
 * Gerçek üründe bu işi model yapıyor (`propose_contract_type`). Burada iki
 * senaryo olduğu için kelime listesi yetiyor; eşleşme yoksa hizmet
 * senaryosuna düşülür ve bölüm metni çıktının temsilî olduğunu zaten söylüyor.
 */
const RENTAL_HINTS = [
  "kira",
  "kirac",
  "daire",
  "ev sahib",
  "taşınmaz",
  "tasinmaz",
  "rent",
  "lease",
  "let my",
  "letting",
  "tenant",
  "landlord",
  "apartment",
  "flat",
];

export function matchScenario(text: string): DemoScenario {
  const haystack = text.toLocaleLowerCase("tr");
  return RENTAL_HINTS.some((hint) => haystack.includes(hint)) ? RENTAL : SERVICE;
}

export function getScenario(id: DemoScenarioId): DemoScenario {
  return DEMO_SCENARIOS.find(s => s.id === id) ?? SERVICE;
}
