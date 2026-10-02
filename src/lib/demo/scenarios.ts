import type { useTranslations } from "next-intl";

import type { AppLocale } from "@/i18n/routing";
import type { ContractTypeCode } from "@/lib/contracts/interview";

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
 * kırılmaz, `demo.ai.questionFallback` devreye girer.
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

export type DemoScenarioId = "service" | "rental";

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
  /** alan kimliği → soru metninin TAM yolu. Eksikse `ai.questionFallback`. */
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
  questionKeys: {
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
          "Fatura tarihinden itibaren on beş gün içinde ödenmeyen tutarlar için Hizmet Veren'in gecikme faizi talep etme ve hizmeti askıya alma hakkı saklıdır.",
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
          "Taraflardan her biri, {{termination_notice}} önceden yazılı bildirimde bulunmak kaydıyla sözleşmeyi feshedebilir. Fesih tarihine kadar sunulmuş hizmetlerin bedeli Hizmet Veren'e ödenir.\n\n" +
          "Diğer tarafın yükümlülüklerini ihlal etmesi ve kendisine verilen uygun sürede ihlali gidermemesi hâlinde bildirim süresi aranmaz.",
      },
      {
        key: "liability",
        title: "Sorumluluk",
        body:
          "Hizmet Alan, hizmetin yürütülmesi için gerekli bilgi, belge ve erişimleri zamanında sağlamakla yükümlüdür; bunların eksikliğinden doğan gecikmelerden Hizmet Veren sorumlu tutulamaz.\n\n" +
          "Tarafların sözleşmeden doğan sorumluluğu, aksi kanunen öngörülmedikçe, {{liability_cap}} ile sınırlıdır.",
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
      { field: "termination_notice", value: "30 gün" },
    ],
  },
  questionKeys: {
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
          "Kiracı, sözleşmenin imzalanmasıyla birlikte {{deposit_amount}} tutarında depozito öder.\n\n" +
          "Depozito, sözleşmenin sona ermesi ve taşınmazın teslim alınmasının ardından, varsa ödenmemiş kira borcu ile olağan kullanımdan doğmayan hasar bedelleri mahsup edilerek Kiracı'ya iade edilir.",
      },
      {
        key: "term",
        title: "Kira Süresi",
        body:
          "Kira süresi {{lease_start}} tarihinde başlar ve {{lease_duration}} sürelidir. Sürenin sonunda sözleşme tarafların yazılı mutabakatıyla yenilenebilir; yenilemeye ilişkin kanuni hükümler saklıdır.",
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
          "Taraflardan her biri, {{termination_notice}} önceden yazılı bildirimde bulunmak kaydıyla sözleşmeyi feshedebilir. Kiracının kira bedelini ödememesi hâlinde Türk Borçlar Kanunu'nun temerrüde ilişkin hükümleri uygulanır.\n\n" +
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

export const DEMO_SCENARIOS: readonly DemoScenario[] = [SERVICE, RENTAL];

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
  return id === "rental" ? RENTAL : SERVICE;
}
