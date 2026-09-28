/**
 * `/yapay-zeka-ile-sozlesme-hazirlama` sayfasının kendi SSS listesi.
 *
 * `faq-section.tsx`teki `FAQ_ITEMS`in aynı deseni: DIŞA AÇIK, çünkü
 * `structured-data.tsx`teki `AiDraftingStructuredData` aynı listeyi okuyor.
 * Ekranda görünen SSS ile `FAQPage` şemasındaki soru kümesinin sessizce
 * ayrışmasını önlemenin tek yolu tek bir kaynak olması — landing'in kendi
 * `FAQPage`i ve her rehberin kendi `faq` dizisi de aynı gerekçeyle kurulu.
 */
export const AI_DRAFTING_FAQ_ITEMS = [
  "ready",
  "freeForm",
  "missing",
  "formBound",
  "price",
] as const;
