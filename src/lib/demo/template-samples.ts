import type { AppLocale } from "@/i18n/routing";
import type { TemplateValues } from "@/lib/contracts/templates";

/**
 * Landing demosunun şablon yolundaki örnek form değerleri — SAF VERİ.
 *
 * Neden önden dolu: boş bir formda `renderTemplateSections` her zorunlu alan
 * için "[Kiracı girilmedi]" yer tutucusu basar. FR-04 açısından doğru
 * davranış, ama vitrinde ürünün çıktısı kırık görünür. Ziyaretçi alanları
 * değiştirdiğinde belge anında güncellenir; boşaltırsa yer tutucu davranışını
 * da görür, yani kural gizlenmiyor.
 *
 * Değerler `messages/*.json`'da DEĞİL: belgeye giren metin, arayüz kopyası
 * değil (şablonların `content` alanıyla aynı gerekçe). Kimlik/vergi numaraları
 * bilerek örnek görünümlü.
 *
 * Tarihler `today`den TÜRETİLİYOR, sabit yazılmıyor: sabit bir tarih birkaç ay
 * sonra geçmişte kalır ve demo bayat görünür.
 */

function iso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Bir sonraki ayın ilk günü — örnek sözleşmelerin başlangıç tarihi. */
function nextMonthStart(today: Date): string {
  return iso(new Date(today.getFullYear(), today.getMonth() + 1, 1));
}

/** Başlangıçtan bir yıl sonrası — süresi yazılan şablonlar için bitiş. */
function oneYearAfterNextMonth(today: Date): string {
  return iso(new Date(today.getFullYear() + 1, today.getMonth() + 1, 1));
}

type SampleBuilder = (locale: AppLocale, today: Date) => TemplateValues;

const SAMPLES: Readonly<Record<string, SampleBuilder>> = {
  rental: (locale, today) => ({
    landlordName: "Ayşe Korkmaz",
    landlordId: "11111111111",
    tenantName: "Mert Şahin",
    tenantId: "22222222222",
    propertyAddress: "Bahçelievler Mah. Çınar Sok. No: 14/5, Çankaya / Ankara",
    rentAmount: "24500",
    depositAmount: "49000",
    paymentDay: "5",
    paymentMethod: "bank",
    startDate: nextMonthStart(today),
    durationMonths: "12",
    specialTerms:
      locale === "en"
        ? "The property is let unfurnished. Keeping pets requires the Landlord's written consent."
        : "Taşınmaz eşyasız olarak kiralanmıştır. Evcil hayvan bulundurulması Kiraya Veren'in yazılı iznine bağlıdır.",
  }),

  employment: (locale, today) => ({
    employerName:
      locale === "en" ? "Meridyen Architecture Ltd." : "Meridyen Mimarlık Ltd. Şti.",
    employerTaxNo: "1234567890",
    employeeName: "Selin Aydın",
    employeeId: "33333333333",
    position: locale === "en" ? "Project Architect" : "Proje Mimarı",
    workMode: "hybrid",
    workplaceAddress: "Kızılırmak Mah. 1443. Cad. No: 25, Çankaya / Ankara",
    salaryAmount: "68000",
    startDate: nextMonthStart(today),
    weeklyHours: "45",
    annualLeaveDays: "20",
    specialTerms:
      locale === "en"
        ? "Two days a week are worked remotely; the days are agreed with the team lead at the start of each month."
        : "Haftanın iki günü uzaktan çalışılır; günler her ayın başında takım yöneticisiyle birlikte belirlenir.",
  }),

  nda: (locale, today) => ({
    disclosingParty:
      locale === "en" ? "Meridyen Architecture Ltd." : "Meridyen Mimarlık Ltd. Şti.",
    disclosingPartyId: "1234567890",
    receivingParty: "Deniz Yılmaz",
    receivingPartyId: "44444444444",
    purpose:
      locale === "en"
        ? "Assessment of a possible collaboration on the digital infrastructure of a residential project."
        : "Bir konut projesinin dijital altyapısı konusunda olası iş birliğinin değerlendirilmesi.",
    confidentialScope:
      locale === "en"
        ? "Project drawings, cost tables, client lists and unpublished visual material."
        : "Proje çizimleri, maliyet tabloları, müşteri listeleri ve yayımlanmamış görsel malzeme.",
    effectiveDate: nextMonthStart(today),
    durationYears: "3",
  }),

  service: (locale, today) => ({
    providerName: "Deniz Yılmaz",
    providerId: "44444444444",
    clientName: locale === "en" ? "Meridyen Architecture Ltd." : "Meridyen Mimarlık Ltd. Şti.",
    clientId: "1234567890",
    serviceScope:
      locale === "en"
        ? "Maintenance of the corporate website, application of security updates, content updates and a monthly performance report."
        : "Kurumsal web sitesinin bakımı, güvenlik güncellemelerinin uygulanması, içerik güncellemeleri ve aylık performans raporu.",
    feeAmount: "18000",
    paymentSchedule: "monthly",
    startDate: nextMonthStart(today),
    endDate: oneYearAfterNextMonth(today),
  }),
};

/** Bilinmeyen şablon için boş nesne: form yine çalışır, belge yer tutucu gösterir. */
export function templateSampleValues(
  templateId: string,
  locale: AppLocale,
  today: Date,
): TemplateValues {
  return SAMPLES[templateId]?.(locale, today) ?? {};
}
