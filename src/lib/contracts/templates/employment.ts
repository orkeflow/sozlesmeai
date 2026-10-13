import type { ContractTemplate } from "./types";

/** İş sözleşmesi. Madde anahtarları `contract_types.section_keys` ('employment') ile birebir. */
export const employmentTemplate: ContractTemplate = {
  id: "employment",
  contractTypeCode: "employment",
  category: "employment",
  nameKey: "items.employment.name",
  descriptionKey: "items.employment.description",
  version: 3,
  status: "active",
  titleField: "employeeName",
  fields: [
    {
      name: "employerName",
      type: "text",
      group: "parties",
      labelKey: "items.employment.fields.employerName.label",
      required: true,
      maxLength: 160,
    },
    {
      name: "employerTaxNo",
      type: "text",
      group: "parties",
      labelKey: "items.employment.fields.employerTaxNo.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "employeeName",
      type: "text",
      group: "parties",
      labelKey: "items.employment.fields.employeeName.label",
      required: true,
      maxLength: 160,
    },
    {
      name: "employeeId",
      type: "text",
      group: "parties",
      labelKey: "items.employment.fields.employeeId.label",
      required: true,
      maxLength: 40,
    },
    {
      name: "position",
      type: "text",
      group: "subject",
      labelKey: "items.employment.fields.position.label",
      placeholderKey: "items.employment.fields.position.placeholder",
      required: true,
      maxLength: 160,
    },
    {
      name: "workMode",
      type: "select",
      group: "subject",
      labelKey: "items.employment.fields.workMode.label",
      required: true,
      defaultValue: "onsite",
      options: [
        { value: "onsite", labelKey: "items.employment.fields.workMode.options.onsite" },
        { value: "hybrid", labelKey: "items.employment.fields.workMode.options.hybrid" },
        { value: "remote", labelKey: "items.employment.fields.workMode.options.remote" },
      ],
    },
    {
      name: "workplaceAddress",
      type: "textarea",
      group: "subject",
      labelKey: "items.employment.fields.workplaceAddress.label",
      required: true,
      maxLength: 400,
    },
    {
      name: "salaryAmount",
      type: "number",
      group: "financial",
      labelKey: "items.employment.fields.salaryAmount.label",
      placeholderKey: "items.employment.fields.salaryAmount.placeholder",
      required: true,
    },
    {
      name: "startDate",
      type: "date",
      group: "term",
      labelKey: "items.employment.fields.startDate.label",
      required: true,
    },
    {
      name: "weeklyHours",
      type: "number",
      group: "term",
      labelKey: "items.employment.fields.weeklyHours.label",
      placeholderKey: "items.employment.fields.weeklyHours.placeholder",
      required: true,
      defaultValue: "45",
    },
    {
      name: "annualLeaveDays",
      type: "number",
      group: "term",
      labelKey: "items.employment.fields.annualLeaveDays.label",
      placeholderKey: "items.employment.fields.annualLeaveDays.placeholder",
      required: false,
    },
    {
      name: "specialTerms",
      type: "textarea",
      group: "other",
      labelKey: "items.employment.fields.specialTerms.label",
      required: false,
      maxLength: 2000,
    },
  ],
  content: {
    tr: [
      {
        key: "parties",
        titleKey: "items.employment.articles.parties",
        body: `İşveren: {{employerName}}
Vergi No: {{employerTaxNo}}

Çalışan: {{employeeName}}
T.C. Kimlik No: {{employeeId}}`,
      },
      {
        key: "position",
        titleKey: "items.employment.articles.position",
        body: `Çalışan, İşveren nezdinde {{position}} pozisyonunda görev yapacaktır. Çalışan, bu pozisyonun gerektirdiği işleri İşveren'in talimatlarına ve iş yerinde yürürlükte olan kurallara uygun biçimde yerine getirir.`,
      },
      {
        key: "start_date",
        titleKey: "items.employment.articles.start_date",
        body: `İş ilişkisi {{startDate}} tarihinde başlar. Sözleşme belirsiz sürelidir. Bu sözleşmeyle kendiliğinden bir deneme süresi kurulmaz. Deneme kaydı ayrıca açıkça kararlaştırılırsa süre en çok iki ay olabilir; toplu iş sözleşmesiyle dört aya kadar uzatılabilmesine ilişkin hüküm saklıdır. Kararlaştırılan deneme süresinde fesih hâlinde çalışılan günlerin ücret ve diğer hakları korunur.`,
      },
      {
        key: "salary",
        titleKey: "items.employment.articles.salary",
        body: `Çalışan'a aylık {{salaryAmount}} TL brüt ücret ödenir. Ücret, yasal kesintiler yapıldıktan sonra en geç ayda bir Çalışan'ın banka hesabına yatırılır ve ücret hesap pusulası verilir. Ücret, uygulanması gereken asgari ücretin altında olamaz. Fazla çalışma ve diğer kanuni alacaklar bu tutara kendiliğinden dâhil sayılmaz.`,
      },
      {
        key: "working_hours",
        titleKey: "items.employment.articles.working_hours",
        body: `Haftalık normal çalışma süresi {{weeklyHours}} saattir; kanuni üst sınır olan kırk beş saati ve işin niteliğine göre uygulanabilecek daha düşük sınırları aşamaz. Günlük süreler, ara dinlenmeleri, hafta tatili ve gece çalışması mevzuata uygun düzenlenir.

Kanuni denkleştirme hükümleri saklı kalmak üzere, haftalık kırk beş saati aşan fazla çalışmanın saat ücreti yüzde elli zamlı ödenir. Kararlaştırılan haftalık süre kırk beş saatin altındaysa bu süreyi aşan ve kırk beş saate kadar olan fazla sürelerle çalışma yüzde yirmi beş zamlı ödenir. Zamlı ücret yerine serbest zaman kullanımı Çalışan'ın talebine bağlıdır. Fazla çalışmada kanunen gerekli onay alınır ve yıllık iki yüz yetmiş saat sınırına uyulur.`,
      },
      {
        key: "workplace",
        titleKey: "items.employment.articles.workplace",
        body: `Çalışma şekli: {{workMode}}.

Çalışma adresi: {{workplaceAddress}}

Çalışma koşullarında esaslı değişiklikler İşveren tarafından yazılı olarak bildirilir. Çalışan'ın altı iş günü içinde yazılı kabul etmediği esaslı değişiklik kendisini bağlamaz. Bu hüküm işyeri, görev ve ücret değişikliklerinde de uygulanır.

Çalışma şekli uzaktan veya hibrit ise işin yapılma şekli, uzaktan çalışılacak gün ve yerler, İşveren'in sağladığı ekipman ile bunların korunmasına ilişkin yükümlülükler, işe ilişkin giderlerin karşılanması ve İşveren'in Çalışan'la iletişim kurma yolu, taraflarca imzalanan ve bu sözleşmenin parçası olan bir ekte yazılı olarak belirlenir. İşveren, uzaktan çalışmada iş sağlığı ve güvenliği önlemleri konusunda Çalışan'ı bilgilendirir, gerekli eğitimi verir, sağlık gözetimini sağlar ve sağladığı ekipmanla ilgili güvenlik tedbirlerini alır. Çalışan, salt uzaktan çalışması nedeniyle emsal çalışandan farklı işleme tabi tutulmaz.`,
      },
      {
        key: "leave",
        titleKey: "items.employment.articles.leave",
        body: `Taraflar yıllık ücretli izin süresini {{annualLeaveDays}} gün olarak kararlaştırmıştır. Bu süre, Çalışan'ın kıdemi, yaşı ve yaptığı işe göre uygulanması gereken kanuni asgari süreden az olamaz; kanuni asgari süre daha yüksekse o süre uygulanır. Yıllık ücretli izin hakkından vazgeçilemez. İznin kullanımı kanuni usullere göre planlanır.`,
        bodyWhenEmpty: {
          field: "annualLeaveDays",
          body: `Çalışan, yıllık ücretli izne kanuni hak kazanma koşulları gerçekleştiğinde hak kazanır. İzin süresi, kıdem, yaş ve işin niteliğine göre uygulanması gereken kanuni asgari süreden az olamaz. Yıllık ücretli izin hakkından vazgeçilemez. İznin kullanımı kanuni usullere göre planlanır.`,
        },
      },
      {
        key: "confidentiality",
        titleKey: "items.employment.articles.confidentiality",
        body: `Çalışan, görevi sırasında öğrendiği ve korunmaya değer gizli bilgileri işin gereği dışında kullanmaz veya açıklamaz. İş ilişkisi sonrasında sır saklama yükümlülüğü, İşveren'in haklı menfaatinin korunması için gerekli olduğu ölçüde devam eder.

Kanuni bildirimler, yetkili mercilere hukuka uygun açıklamalar ve Çalışan'ın haklarını kullanması bu yükümlülükle engellenemez. Kişisel verilerin işlenmesi ve korunmasında ilgili mevzuata uyulur; bu hüküm tek başına açık rıza veya rekabet yasağı oluşturmaz.`,
      },
      {
        key: "termination",
        titleKey: "items.employment.articles.termination",
        body: `Belirsiz süreli sözleşmenin olağan feshinde kıdeme göre kanuni asgari bildirim süreleri uygulanır. Haklı nedenle derhal fesih hakları saklıdır. İşveren'in feshi, uygulanabilir iş güvencesi hükümleri ile kanuni sebep ve usul koşullarına tabidir; yalnızca bildirim süresine uymak bu koşulları ortadan kaldırmaz. Doğmuş ücret, izin ve tazminat hakları kanuni koşullarına göre ödenir.`,
      },
      {
        key: "special_terms",
        titleKey: "items.employment.articles.special_terms",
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
        titleKey: "items.employment.articles.final_provisions",
        body: `İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer imzalı nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku ve yürürlükteki iş mevzuatı uygulanır.`,
      },
    ],
  },
};
