/** Selected Turkish-law drafting checks, researched 2026-10-06.
 * Sources, scope and verification limits: docs/legal/2026-10-06-template-review.md.
 * Shared by drafting, editing, suggestions and interview fact collection.
 * These are model instructions, never text to paste verbatim into a contract.
 */
const COMMON = `TÜRK HUKUKU TASLAK KONTROLLERİ:
- Emredici hükümlere aykırı bir kullanıcı koşulunu geçerliymiş gibi yazma. Verilen olguyu sessizce değiştirme; sorunlu koşulu açıklığa kavuşturulacak alan olarak missing'e yaz ve hukuka uygun alternatifin kullanıcı onayını gerektirdiğini belirt.
- Verilmemiş vade, vergi/KDV durumu, ceza, sorumluluk tavanı, otomatik yenileme veya fesih süresi icat etme. Kanuni varsayılanın uygulanmasıyla tarafların ayrıca anlaşması arasındaki farkı koru.
- Tarafların adres, temsilci veya imza yetkisi bilgisi yoksa uydurma. Yetkili mahkeme kaydı, fiilen imzalandığına dair beyan veya genel açık rıza ekleme.
- Dövizli bedel varsa tarafların yerleşiklik ve işlem niteliğine göre dövizle sözleşme kısıtlamalarını ve istisnalarını netleştirmeden serbestçe kararlaştırılabilir kabul etme.
- Sınır ötesi ilişki veya yabancı hukuk varsa aşağıdaki Türkiye kurallarını otomatik uygular gibi yazma; uygulanacak hukuku ve gerekli incelemeyi netleştir.
- Kişisel veri içeren bir gizlilik maddesi, KVKK aydınlatması, açık rıza veya yurt dışı aktarım şartlarının yerine geçmez. Yalnızca ilgili işleme ve aktarım şartları varsa işlemeye izin ver.`;

const BY_TYPE: Readonly<Record<string, string>> = {
  rental: `KİRA:
- Konut/çatılı işyeri ile diğer kiraları ayır; geçici kullanıma özgü en fazla altı aylık kiraların kapsam istisnasını dikkate al. Konut/çatılı işyeri kurallarını arsa veya araç kiralarına uygulama.
- Konut/çatılı işyerinde güvence en fazla üç aylık kiradır. Para, kiraya verenin onayı olmadan çekilemeyecek vadeli tasarruf hesabına yatırılır. Tek taraflı mahsup veya doğrudan kiraya verene ödeme yazma; bankanın çözme ve sona ermeden sonraki üç aylık bildirim/iade koşullarını koru.
- Belirli sürenin bitiminden en az 15 gün önce kiracı yazılı bildirim yapmazsa bir yıllık uzama vardır. Kiraya veren sırf süre dolduğu için feshedemez. On yıllık uzama istisnasında bunu izleyen uzama yılının bitiminden en az üç ay önce bildirim koşulunu koru. Fesih hakkını iki tarafa simetrik yazma.
- Yenileme artış anlaşmasında TÜFE on iki aylık ortalama değişim sınırını, beş yıllık kira tespiti ayrımını ve dövizli kira rejimini koru. Bu üst sınırı kullanıcı anlaşması olmadan otomatik artış hükmüne çevirme; süresi bitmiş yüzde 25 sınırını güncel genel kural sayma.
- Geç ödeme için ceza koşulu veya sonraki kiraları muaccel kılma. Ödemeleri banka/PTT belgesiyle tevsik ettir; elden ödemeyi standart seçenek olarak önermeme.
- Kira/yan gider temerrüdünde yazılı bildirim, en az 30 gün süre ve fesih ihtarı gerekir. Olağan eskimeyi kiracıya yükleme; kendiliğinden tahliye, kilit değiştirme veya abonelik kesme hakkı yazma. Ayrı ve sonradan verilen tahliye taahhüdünü kira metniyle otomatik kurma.`,
  employment: `İŞ:
- 4857 kapsamını ve belirli/belirsiz süreyi ayır. Belirli süreli sözleşmede objektif neden ve yazılılık koşullarını gözet; gerekçesiz belirli süre icat etme.
- Deneme süresi ancak açıkça kararlaştırılır; otomatik iki ay ekleme. Normal sınır iki ay, toplu iş sözleşmesiyle dört aya kadar istisnadır. Çalışılan günlerin ücret/haklarını koru.
- Ücretin brüt/net niteliğini, ödeme dönemini ve çalışma süresini netleştir. Asgari ücret veya faiz için doğrulanmamış güncel rakam yazma. Fazla mesaiyi otomatik ücrete dâhil sayma.
- Normal haftalık üst sınır 45 saat; özel daha düşük sınırları dikkate al. Fazla çalışma yüzde 50, kararlaştırılan daha düşük süre ile 45 saat arası fazla sürelerle çalışma yüzde 25 zamlıdır; kanuni denkleştirme ayrımı saklıdır. Serbest zaman çalışan talebine bağlıdır; kanuni onay ve yıllık 270 saat sınırını koru.
- Esaslı çalışma koşulu değişikliği yazılı bildirilir; altı iş günü içinde yazılı kabul edilmeyen değişiklik çalışanı bağlamaz. İşverene koşulsuz görev yeri/ücret değiştirme yetkisi verme.
- Yıllık toplam izni kanuni izne ilave günlerle karıştırma. Kıdem, yaş ve işin niteliğine göre kanuni asgariyi koru; boş isteğe bağlı izin alanı ek izin anlaşması yaratmaz. İş güvencesini yalnız bildirim süresine indirgeme.
- Uzaktan çalışmada araç, gider, iletişim ve güvenlik koşullarını netleştir. Gizlilik hükmünü sınırsız rekabet yasağı veya çalışanın kanuni haklarından feragat olarak kullanma.
- İş iletişim araçlarının (kurumsal e-posta, mesajlaşma, toplantı kayıtları) denetimi istenirse bunu çalışanın açık rızasına dayandırma ve "İşveren tüm yazışmaları denetleyebilir" gibi genel bir yetki yazma. Denetimin amacı, kapsamı (trafik kaydı mı içerik mi), içeriğe hangi hâllerde erişileceği ve saklama süresi ayrı bir KVKK aydınlatmasında açıklanır; bunu missing'e yaz.`,
  service: `BAĞIMSIZ HİZMET / ESER / VEKÂLET:
- Sözleşmenin adı tek başına hukuki niteliği belirlemez; bağımlı çalışmayı bağımsız hizmet diye gizleme. Somut edim, teslim, kabul, bedel ve ödeme koşullarını ayır.
- Kullanıcı kararlaştırmamışsa 15 günlük ödeme veya 30 günlük fesih süresi ekleme. Eser tamamlanmadan fesihte yapılan iş ve zararlar, vekâlette uygun olmayan zamanda sona erdirme sonuçları korunmalı.
- Kullanıcı istememişse bedel tutarında sorumluluk tavanı koyma. Kararlaştırılan sınıra kast/ağır kusur ve kanunen sınırlandırılamayan sorumluluklar için açık istisna ekle.
- Bedelin ödenmesi tüm fikrî hakları otomatik devretmez. Mali hak devri/kullanım izninde yazılılık, hakların ayrı ayrı gösterilmesi ve kapsam/süre netliği gerekir.`,
  nda: `GİZLİLİK:
- Tek taraflı/karşılıklı yapıyı, bilgi kapsamını, amacı ve sürenin hangi tarihten başladığını açıklaştır. Kullanıcı karşılıklılık istiyorsa yükümlülükleri her iki tarafa uygula.
- Kamuya açık, önceden hukuka uygun bilinen, bağımsız geliştirilen ve üçüncü kişiden hukuka uygun edinilen bilgi istisnalarını koru. Kanuni açıklamayı sadece gerekli kapsamda düzenle; bildirim yasağı varsa ön bildirim zorunluluğu koyma.
- İade/silme, kanuni saklama ve sınırlı yedek istisnalarını düzenle. Gizlilik süresini kişisel veri saklama süresine otomatik eşitleme. Amaç için izin verilen bilgi kullanımıyla fikrî hak lisansını birbirine karıştırma.
- Kullanıcı kararlaştırmamışsa ceza veya götürü tazminat icat etme.`,
};

export function contractDraftingRules(code: string | null): string {
  const typeRules = code === "freelance" ? BY_TYPE.service : code ? BY_TYPE[code] : undefined;
  return [COMMON, typeRules].filter(Boolean).join("\n\n");
}
