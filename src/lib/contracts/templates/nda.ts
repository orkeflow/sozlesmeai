import type { ContractTemplate } from "./types";

/** Gizlilik sözleşmesi. Madde anahtarları `contract_types.section_keys` ('nda') ile birebir. */
export const ndaTemplate: ContractTemplate = {
  id: "nda",
  contractTypeCode: "nda",
  category: "confidentiality",
  nameKey: "items.nda.name",
  descriptionKey: "items.nda.description",
  version: 1,
  status: "active",
  titleField: "receivingParty",
  fields: [
    {
      name: "disclosingParty",
      type: "text",
      group: "parties",
      labelKey: "items.nda.fields.disclosingParty.label",
      required: true,
      maxLength: 160,
    },
    {
      name: "disclosingPartyId",
      type: "text",
      group: "parties",
      labelKey: "items.nda.fields.disclosingPartyId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "receivingParty",
      type: "text",
      group: "parties",
      labelKey: "items.nda.fields.receivingParty.label",
      required: true,
      maxLength: 160,
    },
    {
      name: "receivingPartyId",
      type: "text",
      group: "parties",
      labelKey: "items.nda.fields.receivingPartyId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "purpose",
      type: "textarea",
      group: "subject",
      labelKey: "items.nda.fields.purpose.label",
      placeholderKey: "items.nda.fields.purpose.placeholder",
      required: true,
      maxLength: 600,
    },
    {
      name: "confidentialScope",
      type: "textarea",
      group: "subject",
      labelKey: "items.nda.fields.confidentialScope.label",
      placeholderKey: "items.nda.fields.confidentialScope.placeholder",
      required: false,
      maxLength: 800,
    },
    {
      name: "effectiveDate",
      type: "date",
      group: "term",
      labelKey: "items.nda.fields.effectiveDate.label",
      required: true,
    },
    {
      name: "durationYears",
      type: "number",
      group: "term",
      labelKey: "items.nda.fields.durationYears.label",
      placeholderKey: "items.nda.fields.durationYears.placeholder",
      required: true,
      defaultValue: "3",
    },
  ],
  content: {
    tr: [
      {
        key: "parties",
        titleKey: "items.nda.articles.parties",
        body: `Açıklayan Taraf: {{disclosingParty}}
T.C. Kimlik / Vergi No: {{disclosingPartyId}}

Alan Taraf: {{receivingParty}}
T.C. Kimlik / Vergi No: {{receivingPartyId}}`,
      },
      {
        key: "confidential_information",
        titleKey: "items.nda.articles.confidential_information",
        body: `Gizli bilgi, Açıklayan Taraf'ın Alan Taraf'a yazılı, sözlü veya elektronik olarak aktardığı, kamuya açık olmayan her türlü bilgidir.

Kapsam: {{confidentialScope}}

Bilginin gizli olduğunun ayrıca işaretlenmemiş olması, onu bu sözleşmenin kapsamı dışına çıkarmaz.`,
      },
      {
        key: "obligations",
        titleKey: "items.nda.articles.obligations",
        body: `Alan Taraf, gizli bilgiyi yalnızca şu amaçla kullanır: {{purpose}}

Alan Taraf gizli bilgiyi üçüncü kişilerle paylaşamaz; yalnızca bu amaç için bilmesi gereken çalışanlarına ve danışmanlarına, onları aynı gizlilik yükümlülüğüne bağlamak kaydıyla aktarabilir. Alan Taraf, gizli bilgiyi kendi gizli bilgilerine gösterdiği özenden az olmamak üzere korur.`,
      },
      {
        key: "term",
        titleKey: "items.nda.articles.term",
        body: `Sözleşme {{effectiveDate}} tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren {{durationYears}} yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz.`,
      },
      {
        key: "exceptions",
        titleKey: "items.nda.articles.exceptions",
        body: `Aşağıdaki bilgiler gizli bilgi sayılmaz: paylaşıldığı anda kamuya açık olan bilgiler; Alan Taraf'ın kusuru olmaksızın kamuya açık hâle gelen bilgiler; Alan Taraf'ın gizlilik yükümlülüğü altında olmayan üçüncü bir kişiden hukuka uygun biçimde edindiği bilgiler; Alan Taraf'ın gizli bilgiden bağımsız olarak kendi ürettiği bilgiler.

Yetkili bir merci tarafından hukuken zorunlu kılınan açıklamalar bu maddeye aykırılık oluşturmaz; Alan Taraf mümkün olan en kısa sürede Açıklayan Taraf'ı bilgilendirir.`,
      },
      {
        key: "remedies",
        titleKey: "items.nda.articles.remedies",
        body: `Gizlilik yükümlülüğünün ihlali hâlinde Açıklayan Taraf, ihlalin durdurulmasını ve doğan zararının giderilmesini talep edebilir. Bu sözleşme, taraflar arasında ayrıca bir ticari ilişki kurulduğu anlamına gelmez ve hiçbir tarafa lisans veya kullanım hakkı vermez.`,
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
        titleKey: "items.nda.articles.final_provisions",
        body: `İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.`,
      },
    ],
  },
};
