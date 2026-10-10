import type { ContractTemplate } from "./types";

/** Hizmet sözleşmesi. Madde anahtarları `contract_types.section_keys` ('service') ile birebir. */
export const serviceTemplate: ContractTemplate = {
  id: "service",
  contractTypeCode: "service",
  category: "services",
  nameKey: "items.service.name",
  descriptionKey: "items.service.description",
  version: 2,
  status: "active",
  titleField: "clientName",
  fields: [
    {
      name: "providerName",
      type: "text",
      group: "parties",
      labelKey: "items.service.fields.providerName.label",
      required: true,
      maxLength: 160,
    },
    {
      name: "providerId",
      type: "text",
      group: "parties",
      labelKey: "items.service.fields.providerId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "clientName",
      type: "text",
      group: "parties",
      labelKey: "items.service.fields.clientName.label",
      required: true,
      maxLength: 160,
    },
    {
      name: "clientId",
      type: "text",
      group: "parties",
      labelKey: "items.service.fields.clientId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "serviceScope",
      type: "textarea",
      group: "subject",
      labelKey: "items.service.fields.serviceScope.label",
      placeholderKey: "items.service.fields.serviceScope.placeholder",
      required: true,
      maxLength: 1200,
    },
    {
      name: "feeAmount",
      type: "number",
      group: "financial",
      labelKey: "items.service.fields.feeAmount.label",
      placeholderKey: "items.service.fields.feeAmount.placeholder",
      required: true,
    },
    {
      name: "paymentSchedule",
      type: "select",
      group: "financial",
      labelKey: "items.service.fields.paymentSchedule.label",
      required: true,
      defaultValue: "monthly",
      options: [
        { value: "monthly", labelKey: "items.service.fields.paymentSchedule.options.monthly" },
        { value: "milestone", labelKey: "items.service.fields.paymentSchedule.options.milestone" },
        { value: "onDelivery", labelKey: "items.service.fields.paymentSchedule.options.onDelivery" },
      ],
    },
    {
      name: "startDate",
      type: "date",
      group: "term",
      labelKey: "items.service.fields.startDate.label",
      required: true,
    },
    {
      name: "endDate",
      type: "date",
      group: "term",
      labelKey: "items.service.fields.endDate.label",
      required: false,
    },
  ],
  content: {
    tr: [
      {
        key: "parties",
        titleKey: "items.service.articles.parties",
        body: `Hizmet Veren: {{providerName}}
T.C. Kimlik / Vergi No: {{providerId}}

Hizmet Alan: {{clientName}}
T.C. Kimlik / Vergi No: {{clientId}}`,
      },
      {
        key: "scope",
        titleKey: "items.service.articles.scope",
        body: `Hizmet Veren, Hizmet Alan'a aşağıda tanımlanan hizmeti sunmayı taahhüt eder.

{{serviceScope}}

Kapsam dışındaki taleplerin kapsamı, bedeli ve süreye etkisi tarafların yazılı mutabakatıyla belirlenir.

Bu şablon bağımsız hizmet sunumu için hazırlanmıştır. İlişkinin hukuki niteliği, bu adlandırmadan değil fiilî çalışma koşullarından belirlenir; işçi-işveren ilişkisi varsa iş mevzuatının emredici hükümleri uygulanır.`,
      },
      {
        key: "payment",
        titleKey: "items.service.articles.payment",
        body: `Hizmet bedeli {{feeAmount}} TL olarak kararlaştırılmıştır. Ödeme planı: {{paymentSchedule}}.

Ödeme vadesi kararlaştırılan plana göre belirlenir. Planın açıklamadığı vade, vergi ve gider koşulları ayrıca yazılı olarak netleştirilir. Temerrüt hâlinde kanuni koşullara göre faiz ve diğer haklar talep edilebilir. Hizmeti askıya alma veya sona erdirme, uygulanabilir bildirim ve süre verme koşullarına tabidir; faturanın düzenlenmesi tek başına otomatik askıya alma hakkı doğurmaz.`,
      },
      {
        key: "term",
        titleKey: "items.service.articles.term",
        body: `Sözleşme {{startDate}} tarihinde başlar ve {{endDate}} tarihinde sona erer. Tarafların yazılı mutabakatı ile süre uzatılabilir.`,
        bodyWhenEmpty: {
          field: "endDate",
          body: `Sözleşme {{startDate}} tarihinde başlar. Bitiş tarihi kararlaştırılmadığından ilişki belirsiz süreli olarak düzenlenmiştir. Sona erdirme koşulları fesih maddesine ve ilişkinin niteliğine göre uygulanacak kanuni hükümlere tabidir.`,
        },
      },
      {
        key: "termination",
        titleKey: "items.service.articles.termination",
        body: `Sözleşmenin sona erdirilmesinde ilişkinin niteliğine göre uygulanacak kanuni hükümler esas alınır. İhlal hâlinde kanunen gerekli bildirim ve süre verme koşulları yerine getirilir.

Sona erme tarihinde yapılan iş, teslimler, ödenen avanslar ve doğmuş alacaklar hesaplaşmaya konu edilir. İlişki eser sözleşmesi niteliğindeyse, iş sahibinin eser tamamlanmadan feshi hâlinde yapılan kısmın karşılığı ve yüklenicinin zararlarının giderilmesine ilişkin hükümler; vekâlet niteliğindeyse uygun olmayan zamanda sona erdirmenin sonuçları saklıdır.`,
      },
      {
        key: "liability",
        titleKey: "items.service.articles.liability",
        body: `Hizmet Veren, hizmeti mesleki özenle sunar. Hizmet Alan gerekli bilgi, belge ve erişimleri zamanında sağlar. Eksiklikler ve bunların işe etkisi yazılı olarak bildirilir; sorumluluk tarafların kusuru, zararla nedensellik bağı ve uygulanacak kanuni hükümler dikkate alınarak belirlenir.

Bu sözleşme kendiliğinden bir sorumluluk tavanı oluşturmaz. Ayrıca kararlaştırılacak bir sınır, kast veya ağır kusurdan doğan sorumluluğu ve kanunen sınırlandırılması yasaklanan sorumlulukları kapsayamaz.

Hizmet sırasında öğrenilen korunmaya değer gizli bilgiler amaç dışında kullanılmaz veya hukuki bir gerekçe olmadan açıklanmaz. Kişisel veriler yalnızca uygulanabilir işleme şartları ve güvenlik tedbirleri çerçevesinde işlenir. Bir eser ortaya çıkarsa bedelin ödenmesi tek başına tüm fikrî hakların devri sayılmaz; mali hak devri veya kullanım izni yazılı olarak ve konu olan haklar ayrı ayrı belirtilerek düzenlenir.`,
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
        titleKey: "items.service.articles.final_provisions",
        body: `İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.`,
      },
    ],
  },
};
