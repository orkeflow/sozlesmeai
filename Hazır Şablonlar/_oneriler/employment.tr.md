# İş sözleşmesi — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir.

2026-10-14 triyajı: 2026-09-18 tarihli beş öneri (`start_date`, `salary`,
`working_hours`, `leave`, `workplace`) 2026-10-06 sürüm 2 düzeltmesiyle karşılandı ya
da gerekçeyle reddedildi ve bu dosyadan çıkarıldı (karar tablosu
`docs/legal/2026-10-13-uyum-raporu.md` §5). Aşağıdakiler 2026-10-14 denetiminin yeni
bulgularıdır; ikisi de mevcut maddede düzenlemedir, migration gerektirmez.

## workplace
### Proposal
Çalışma şekli: {{workMode}}.

Çalışma adresi: {{workplaceAddress}}

Çalışma koşullarında esaslı değişiklikler İşveren tarafından yazılı olarak bildirilir. Çalışan'ın altı iş günü içinde yazılı kabul etmediği esaslı değişiklik kendisini bağlamaz. Bu hüküm işyeri, görev ve ücret değişikliklerinde de uygulanır.

Çalışma şekli uzaktan veya hibrit ise işin yapılma şekli, uzaktan çalışılacak gün ve yerler, İşveren'in sağladığı ekipman ile bunların korunmasına ilişkin yükümlülükler, işe ilişkin giderlerin karşılanması ve İşveren'in Çalışan'la iletişim kurma yolu, taraflarca imzalanan ve bu sözleşmenin parçası olan bir ekte yazılı olarak belirlenir. İşveren, uzaktan çalışmada iş sağlığı ve güvenliği önlemleri konusunda Çalışan'ı bilgilendirir, gerekli eğitimi verir, sağlık gözetimini sağlar ve sağladığı ekipmanla ilgili güvenlik tedbirlerini alır. Çalışan, salt uzaktan çalışması nedeniyle emsal çalışandan farklı işleme tabi tutulmaz.

### Rationale
New finding 2026-10-14 (priority `orta`); an existing-article edit.

İş K. 14/4–6 (verified 2026-10-14) says three things:
- remote work is an employment relation "yazılı olarak kurulan" (14/4);
- the contract **contains** the job definition, manner, duration and place of work, the wage and its payment, the equipment the employer provides and the duties to protect it, how the employer communicates with the worker, and general and special working conditions (14/5);
- equal treatment and the employer's health-and-safety duties (14/6).

The shipped sentence ("…ayrıca yazılı olarak belirlenir") pushes the 14/5 content into an undefined separate writing. A remote contract printed from this template therefore lacks content the statute says it contains.

What the proposal does:
- The job definition, duration, place and wage are already in `position`, `start_date`, `workplace` and `salary`.
- The remaining 14/5 items go into a signed annex that is declared part of the contract.
- The 14/6 duties are stated as the statute states them.

The paragraph is conditional ("…uzaktan veya hibrit ise"), because `bodyWhenEmpty` cannot branch on a select value. It reads harmlessly in an on-site contract. If the owner prefers, a code change can omit it when `workMode = onsite`.

No number is printed. Avukat teyidi önerilir: whether a signed annex satisfies "sözleşmede … yer alır" is doctrine, not text.

## final_provisions
### Proposal
İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer imzalı nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku ve yürürlükteki iş mevzuatı uygulanır.

### Rationale
New finding 2026-10-14 (priority `düşük`); an existing-article edit.

The shipped text says "İmzalı bir nüshası işçiye teslim edilir". "işçi" appears nowhere else in the document: the role is "Çalışan" in `parties` and in every other article, and the signature block heading is derived from it. The sentence is also silent on the employer's copy, while invariant 3 (charter) asks for one copy to each party.

The proposal aligns the article with the other three templates' `final_provisions` and keeps the "imzalı nüsha" point (HMK 200, verified 2026-10-14). There is no venue clause (İş Mah. K. 6/5, verified 2026-10-14, voids venue agreements contrary to art. 6).
