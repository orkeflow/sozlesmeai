import type { ContractTemplate } from "./types";

/** Gizlilik sözleşmesi. Madde anahtarları `contract_types.section_keys` ('nda') ile birebir. */
export const ndaTemplate: ContractTemplate = {
  id: "nda",
  contractTypeCode: "nda",
  category: "confidentiality",
  nameKey: "items.nda.name",
  descriptionKey: "items.nda.description",
  version: 3,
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
        bodyWhenEmpty: {
          field: "confidentialScope",
          body: `Gizli bilgi, belirtilen paylaşım amacı kapsamında Açıklayan Taraf tarafından aktarılan, niteliği veya paylaşım koşulları gereği gizli olduğu makul olarak anlaşılabilen, kamuya açık olmayan ticari, teknik veya mali bilgidir. Sırf bir bilginin paylaşılmış olması, onu bu tanımın ve istisnaların dışında da gizli hâle getirmez.`,
        },
      },
      {
        key: "obligations",
        titleKey: "items.nda.articles.obligations",
        body: `Alan Taraf, gizli bilgiyi yalnızca şu amaçla kullanır: {{purpose}}

Alan Taraf gizli bilgiyi üçüncü kişilerle paylaşamaz; yalnızca bu amaç için bilmesi gereken çalışanlarına ve danışmanlarına uygun gizlilik yükümlülüğü altında aktarabilir. Alan Taraf bilgiyi, makul güvenlik tedbirleri ve kendi benzer gizli bilgilerine gösterdiği özenden az olmayan bir özenle korur. Yetkisiz erişim veya açıklamayı öğrendiğinde diğer tarafı gecikmeksizin bilgilendirir ve zararın azaltılması için gerekli tedbirleri alır.

Kişisel veri paylaşımı varsa taraflar ilgili işleme ve aktarım şartlarını ayrıca sağlar. Bu sözleşmenin imzalanması, ilgili kişinin açık rızası, aydınlatma metni veya yurt dışına aktarım güvencesi yerine geçmez.`,
      },
      {
        key: "term",
        titleKey: "items.nda.articles.term",
        body: `Sözleşme {{effectiveDate}} tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren {{durationYears}} yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz. Bu sürenin dolması, ticari sırların ve kişisel verilerin kanundan doğan korumasını sona erdirmez.`,
      },
      {
        key: "exceptions",
        titleKey: "items.nda.articles.exceptions",
        body: `Aşağıdaki bilgiler gizli bilgi sayılmaz: paylaşım öncesinde Alan Taraf'ın hukuka uygun biçimde bildiği ve gizlilik yükümlülüğü taşımadığı bilgiler; paylaşıldığı anda kamuya açık olan bilgiler; Alan Taraf'ın kusuru olmaksızın kamuya açık hâle gelen bilgiler; gizlilik yükümlülüğü altında olmayan üçüncü kişiden hukuka uygun edinilen bilgiler; gizli bilgiden bağımsız geliştirilen bilgiler. Alan Taraf dayandığı istisnayı gösteren kayıtları saklar.

Hukuken zorunlu açıklamalar veya hakların kullanılması için kanunen izin verilen açıklamalar ihlal sayılmaz. Alan Taraf, bildirim hukuken yasaklanmamışsa Açıklayan Taraf'ı mümkünse önceden bilgilendirir ve açıklamayı hukuken gerekli kapsamla sınırlar.`,
      },
      {
        key: "remedies",
        titleKey: "items.nda.articles.remedies",
        body: `Gizlilik yükümlülüğünün ihlali hâlinde Açıklayan Taraf, kanuni koşullar çerçevesinde ihlalin durdurulmasını, uygun geçici hukuki korumayı ve zararının giderilmesini talep edebilir. Bu sözleşme kendiliğinden cezai şart veya götürü tazminat oluşturmaz.

Paylaşım amacı sona erdiğinde veya Açıklayan Taraf yazılı olarak istediğinde, Alan Taraf gizli bilgileri makul sürede iade eder veya güvenli biçimde siler ve yapılan işlemi yazılı olarak bildirir. Kanuni saklama yükümlülüğü veya bir hakkın korunması için gerekli kayıtlar, yalnızca bu gerekçeyle sınırlı erişim altında tutulur. Olağan yedeklerdeki kopyalar normal silme döngüsüne kadar kullanıma kapalı tutulur; bu istisna kişisel veriler için kanuni silme sürelerini uzatmaz. Elde kalan kayıtların gizliliği kararlaştırılan süre boyunca korunur; kanuni yükümlülükler ayrıca devam eder.

Bu sözleşme ayrıca bir ticari ilişki veya fikrî hak devri kurmaz. Yalnızca belirtilen amaç için izin verilen bilgi kullanımını düzenler; bunun dışında lisans veya kullanım hakkı vermez.`,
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
