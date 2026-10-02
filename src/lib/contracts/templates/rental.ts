import type { ContractTemplate } from "./types";

/**
 * Kira sözleşmesi. Madde anahtarları `contract_types.section_keys` ('rental')
 * ile birebir — bkz. 20260912100000_template_contract_types.sql.
 *
 * `parties` maddesinin "Rol: değer" satır biçimi zorunludur: imza bloğundaki
 * taraf başlıklarını `document-model.ts` → `partyLabels()` bu satırlardan
 * türetir ve "T.C. Kimlik / Vergi No" gibi öznitelik satırlarını eler.
 */
export const rentalTemplate: ContractTemplate = {
  id: "rental",
  contractTypeCode: "rental",
  category: "lease",
  nameKey: "items.rental.name",
  descriptionKey: "items.rental.description",
  version: 1,
  status: "active",
  titleField: "tenantName",
  fields: [
    {
      name: "landlordName",
      type: "text",
      group: "parties",
      labelKey: "items.rental.fields.landlordName.label",
      placeholderKey: "items.rental.fields.landlordName.placeholder",
      required: true,
      maxLength: 160,
    },
    {
      name: "landlordId",
      type: "text",
      group: "parties",
      labelKey: "items.rental.fields.landlordId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "tenantName",
      type: "text",
      group: "parties",
      labelKey: "items.rental.fields.tenantName.label",
      placeholderKey: "items.rental.fields.tenantName.placeholder",
      required: true,
      maxLength: 160,
    },
    {
      name: "tenantId",
      type: "text",
      group: "parties",
      labelKey: "items.rental.fields.tenantId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "propertyAddress",
      type: "textarea",
      group: "subject",
      labelKey: "items.rental.fields.propertyAddress.label",
      placeholderKey: "items.rental.fields.propertyAddress.placeholder",
      required: true,
      maxLength: 400,
    },
    {
      name: "rentAmount",
      type: "number",
      group: "financial",
      labelKey: "items.rental.fields.rentAmount.label",
      placeholderKey: "items.rental.fields.rentAmount.placeholder",
      required: true,
    },
    {
      name: "depositAmount",
      type: "number",
      group: "financial",
      labelKey: "items.rental.fields.depositAmount.label",
      placeholderKey: "items.rental.fields.depositAmount.placeholder",
      required: false,
    },
    {
      name: "paymentDay",
      type: "number",
      group: "financial",
      labelKey: "items.rental.fields.paymentDay.label",
      placeholderKey: "items.rental.fields.paymentDay.placeholder",
      required: true,
    },
    {
      name: "paymentMethod",
      type: "select",
      group: "financial",
      labelKey: "items.rental.fields.paymentMethod.label",
      required: true,
      defaultValue: "bank",
      options: [
        { value: "bank", labelKey: "items.rental.fields.paymentMethod.options.bank" },
        { value: "cash", labelKey: "items.rental.fields.paymentMethod.options.cash" },
      ],
    },
    {
      name: "startDate",
      type: "date",
      group: "term",
      labelKey: "items.rental.fields.startDate.label",
      required: true,
    },
    {
      name: "durationMonths",
      type: "number",
      group: "term",
      labelKey: "items.rental.fields.durationMonths.label",
      placeholderKey: "items.rental.fields.durationMonths.placeholder",
      required: true,
      defaultValue: "12",
    },
    {
      name: "specialTerms",
      type: "textarea",
      group: "other",
      labelKey: "items.rental.fields.specialTerms.label",
      placeholderKey: "items.rental.fields.specialTerms.placeholder",
      required: false,
      maxLength: 2000,
    },
  ],
  content: {
    tr: [
      {
        key: "parties",
        titleKey: "items.rental.articles.parties",
        body: `Kiraya Veren: {{landlordName}}
T.C. Kimlik / Vergi No: {{landlordId}}

Kiracı: {{tenantName}}
T.C. Kimlik / Vergi No: {{tenantId}}`,
      },
      {
        key: "subject",
        titleKey: "items.rental.articles.subject",
        body: `İşbu sözleşmenin konusu, aşağıda adresi belirtilen taşınmazın Kiraya Veren tarafından Kiracı'ya kiralanmasıdır.

Taşınmazın adresi: {{propertyAddress}}

Kiracı, taşınmazı sözleşmede öngörülen kullanım amacı dışında kullanamaz.`,
      },
      {
        key: "rent",
        titleKey: "items.rental.articles.rent",
        body: `Aylık kira bedeli {{rentAmount}} TL olarak kararlaştırılmıştır. Kira bedeli, tarafların yazılı mutabakatı olmaksızın sözleşme süresi içinde değiştirilemez.`,
      },
      {
        key: "deposit",
        titleKey: "items.rental.articles.deposit",
        omitWhenEmpty: "depositAmount",
        body: `Kiracı, sözleşmenin imzalanmasıyla birlikte Kiraya Veren'e {{depositAmount}} TL tutarında depozito öder. Depozito, sözleşmenin sona ermesi ve taşınmazın teslim edilmesinden sonra, varsa hasar bedelleri ve ödenmemiş borçlar mahsup edilerek Kiracı'ya iade edilir.`,
      },
      {
        key: "term",
        titleKey: "items.rental.articles.term",
        body: `Kira süresi {{startDate}} tarihinde başlar ve {{durationMonths}} ay devam eder. Sürenin bitiminden en az otuz gün önce taraflardan biri yazılı bildirimde bulunmazsa sözleşme aynı koşullarla bir yıl uzamış sayılır.`,
      },
      {
        key: "payment",
        titleKey: "items.rental.articles.payment",
        body: `Kira bedeli her ayın {{paymentDay}}. günü {{paymentMethod}} yoluyla Kiraya Veren'e ödenir. Ödemenin gecikmesi hâlinde Kiraya Veren'in gecikme faizi talep etme hakkı saklıdır.`,
      },
      {
        key: "obligations",
        titleKey: "items.rental.articles.obligations",
        body: `Kiracı, taşınmazı özenle kullanmak ve kendi kusurundan doğan hasarları gidermekle yükümlüdür. Kiraya Veren, taşınmazı sözleşmede öngörülen kullanıma elverişli hâlde teslim etmek ve süre boyunca bu hâlde bulundurmakla yükümlüdür.

Kiracı, Kiraya Veren'in yazılı izni olmaksızın taşınmazda kalıcı değişiklik yapamaz, taşınmazı başkasına devredemez veya alt kiraya veremez.`,
      },
      {
        key: "utilities",
        titleKey: "items.rental.articles.utilities",
        body: `Elektrik, su, doğal gaz ve internet gibi abonelik bedelleri ile kullanımdan doğan aidat giderleri Kiracı'ya aittir. Ana yapıya ilişkin zorunlu giderler ve emlak vergisi Kiraya Veren'e aittir.`,
      },
      {
        key: "termination",
        titleKey: "items.rental.articles.termination",
        body: `Taraflardan her biri, diğerinin sözleşmeden doğan yükümlülüklerini ihlal etmesi ve kendisine verilen uygun sürede ihlali gidermemesi hâlinde sözleşmeyi feshedebilir. Fesih hâlinde Kiracı, taşınmazı teslim aldığı hâliyle boşaltarak Kiraya Veren'e teslim eder.`,
      },
      {
        key: "special_terms",
        titleKey: "items.rental.articles.special_terms",
        omitWhenEmpty: "specialTerms",
        body: `{{specialTerms}}`,
      },
      /**
       * Kapanış maddesi (2026-09-14). Nüsha sayısı ve teslim, ispat gücü
       * bakımından belgenin en pratik cümlesi: HMK m.200 anlamında senedin
       * kimde olduğunu gösterir.
       *
       * YETKİLİ MAHKEME MADDESİ BİLEREK YOK. HMK m.17 yetki sözleşmesini
       * yalnız tacirlere ve kamu tüzel kişilerine tanıyor; bu şablonların
       * taraflarından en az biri normalde gerçek kişi. İş davalarında yetki
       * İş Mahkemeleri K. m.6 ile KESİN, taşınmaza ilişkin ayni hak
       * davalarında HMK m.12 ile kesin. Kalıp bir yetki maddesi bu üç halde
       * ya geçersiz ya yanıltıcı olurdu — yalnızca uygulanacak hukuk yazılıyor.
       *
       * "İmzalayanlar temsile yetkilidir" beyanı da YOK: taraf gerçek kişi
       * olabiliyor (bkz. parties maddesindeki "T.C. Kimlik / Vergi No"), ve
       * imzalı bir belgenin içine yanlış olabilecek bir beyan konmaz.
       */
      {
        key: "final_provisions",
        titleKey: "items.rental.articles.final_provisions",
        body: `İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.`,
      },
    ],
  },
};
