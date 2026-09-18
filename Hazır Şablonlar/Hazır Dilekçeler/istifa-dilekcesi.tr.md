# İstifa dilekçesi

İş ilişkisinin çalışan tarafından sonlandırılmasını, son çalışma gününü ve devir teslimi kayda geçirir.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/resignation.ts`
> `resignation` · `resignation` · v1 · İnsan kaynakları

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `employeeName` | Ad soyad | text | Taraflar | evet | — |
| `employeeId` | T.C. kimlik no | text | Taraflar | evet | — |
| `employerName` | İşveren unvanı | text | Taraflar | evet | — |
| `position` | Görev / pozisyon | text | Sözleşmenin konusu | evet | — |
| `resignationDate` | Bildirim tarihi | date | Süre ve tarihler | evet | — |
| `lastWorkingDay` | Son çalışma günü | date | Süre ve tarihler | evet | — |
| `handoverNotes` | Devir teslim notları | textarea | Ek bilgiler | hayır | — |
| `specialTerms` | Ek açıklamalar | textarea | Ek bilgiler | hayır | — |

## Dilekçe metni

### 1. Taraflar

Çalışan: [Ad soyad]
T.C. Kimlik No: [T.C. kimlik no]

İşveren: [İşveren unvanı]

### 2. İstifa Beyanı

[İşveren unvanı] nezdinde [Görev / pozisyon] pozisyonunda yürütmekte olduğum görevimden kendi isteğimle ayrılmak istiyorum. İşbu bildirimi [Bildirim tarihi] tarihinde sunuyorum.

Ayrılma kararım kendi irademle alınmıştır.

**Önerilen değişiklik**

> [İşveren unvanı] nezdinde [Pozisyon] pozisyonunda yürütmekte olduğum görevimden kendi isteğimle ayrılmak istiyorum. İşbu bildirimi [İstifa tarihi] tarihinde sunuyorum.

**Gerekçe** — Tek değişiklik, "Ayrılma kararım kendi irademle alınmıştır." cümlesinin çıkarılması. Bu cümle belgeyi dolduran çalışana hiçbir şey kazandırmıyor, buna karşılık bir şey kaybettiriyor: istifanın baskıyla ettirildiği sonradan ileri sürülürse, imzalı belgedeki bu cümle doğrudan karşı delil hâline geliyor. İlk cümlede zaten "kendi isteğimle" ifadesi var; ikinci cümle yalnızca aynı beyanı pekiştirerek ispat yükünü ağırlaştırıyor.

Belgeyi birinci tekil şahısla dolduran taraf çalışan olduğuna göre, ürünün kullanıcısının aleyhine çalışan bir cümleyi varsayılan olarak metne koyması savunulabilir değil. Kullanıcı isterse "Özel şartlar" alanına kendisi ekleyebilir.

Buna bağlı ikinci uyarı: çalışanın İş Kanunu m.24 kapsamında haklı bir fesih nedeni varsa (ücretin veya fazla mesai alacağının ödenmemesi, sigorta priminin eksik yatırılması, işverenin veya bir başka çalışanın davranışlarının katlanılamaz hâle gelmesi gibi), bu nedeni belirtmeden istifa etmek kıdem tazminatı hakkını kaybettirir. Bu şablon yalnızca sebepsiz istifa üretiyor; haklı neden varsa `Hazır Dilekçeler/taslak-hakli-nedenle-fesih.tr.md` kullanılmalı. Form tarafında bu ayrımı soran bir adım önerilir.

### 3. Son Çalışma Günü

Son çalışma günüm [Son çalışma günü] tarihidir. Bu tarihe kadar yürürlükteki iş mevzuatından ve iş sözleşmemden doğan yükümlülüklerimi yerine getireceğim.

**Önerilen değişiklik**

> Son çalışma günüm [Son çalışma günü] tarihidir. Bu tarih, İş Kanunu m.17 uyarınca kıdemime göre öngörülen bildirim süresi gözetilerek belirlenmiştir.
>
> Bu tarihe kadar yürürlükteki iş mevzuatından ve iş sözleşmemden doğan yükümlülüklerimi yerine getireceğim.

**Gerekçe** — Bildirim süresine uyulmaması istifa eden çalışanı ihbar tazminatı borçlusu yapar ve mevcut metinde bu konuda ne bir cümle ne bir alan var. Süre kıdeme bağlı: altı aya kadar iki hafta, altı ay ile bir buçuk yıl arası dört hafta, bir buçuk ile üç yıl arası altı hafta, üç yıldan fazla sekiz hafta.

İki iyileştirme birlikte önerilir. Şablona `employmentStartDate` (isteğe bağlı, tarih) eklenirse form, kıdeme karşılık gelen asgari bildirim süresini hesaplayıp son çalışma günü için bir alt sınır gösterebilir. Bağımsız olarak, `lastWorkingDay` tarihinin `resignationDate` tarihinden önce olamayacağı doğrulaması eklenmelidir — bugün iki tarih serbestçe çelişebiliyor ve belge kendi içinde tutarsız çıkabiliyor. AI görüşme yolunda `notice_period` alanı zaten mevcut.

### 4. Devir Teslim

_**Devir teslim notları** boş bırakılırsa bu madde belgeye hiç girmez._

Son çalışma günüme kadar devredilecek işler, dosyalar ve zimmetimde bulunan eşyalar aşağıdaki gibidir:

[Devir teslim notları]

Devir teslim, İşveren'in belirleyeceği kişiye yazılı olarak yapılacaktır.

### 5. Hak ve Alacaklar

Son çalışma günü itibarıyla tahakkuk etmiş ücret, kullanılmayan yıllık izin ve varsa diğer alacaklarımın yürürlükteki mevzuata uygun biçimde ödenmesini talep ederim. İşbu bildirim, doğmuş ve doğacak yasal haklarımdan feragat ettiğim anlamına gelmez.

**Önerilen değişiklik**

> Son çalışma günü itibarıyla tahakkuk etmiş ücretimin, kullanılmayan yıllık izin ücretimin ve varsa diğer alacaklarımın yürürlükteki mevzuata uygun biçimde ödenmesini talep ederim.
>
> İşbu bildirim, doğmuş ve doğacak yasal haklarımdan feragat ettiğim anlamına gelmez; bir ibraname veya sulh anlaşması niteliğinde değildir.

**Gerekçe** — Mevcut madde zaten bu belgedeki en değerli cümleyi taşıyor ve korunmalı. Tek ekleme, ikinci paragrafın sonundaki açıklık: uygulamada istifa dilekçeleri zaman zaman ibraname yerine kullanılmaya çalışılıyor; belgenin ne olmadığını açıkça yazmak bu tartışmayı baştan kapatıyor.

### 6. Gizlilik

İş ilişkim süresince öğrendiğim ticari sır niteliğindeki bilgileri ve müşteri bilgilerini, iş ilişkisinin sona ermesinden sonra da üçüncü kişilerle paylaşmayacağımı beyan ederim.

**Önerilen değişiklik**

> İş ilişkim süresince öğrendiğim ticari sır niteliğindeki bilgileri ve müşteri bilgilerini, iş ilişkisinin sona ermesinden sonra da üçüncü kişilerle paylaşmayacağımı beyan ederim. İşbu beyan, iş sözleşmemde yer alan gizlilik yükümlülüğünün kapsamını genişletmez ve yeni bir yükümlülük doğurmaz.

**Gerekçe** — İki değişiklik önerilir. Birincisi maddenin isteğe bağlı olması: tek taraflı bir dilekçeye koşulsuz ve süresiz bir gizlilik taahhüdü konuyor ve bu taahhüt yalnızca işverene yarıyor. İş sözleşmesinde gizlilik hükmü zaten varsa madde tekrardan ibaret; yoksa çalışanın ayrılırken tek taraflı olarak üstlendiği yeni bir yük hâline geliyor. Yeni alan: `includeConfidentiality` (seçim), madde `omitWhenEmpty` ile ona bağlanmalı.

İkincisi, madde kalacaksa son cümle eklenmeli: beyanın mevcut yükümlülüğün kapsamını genişletmediğini yazmak, dilekçeyi imzalamanın sözleşmede olmayan bir borç doğurmasını önler.

### 7. Ek Açıklamalar

_**Ek açıklamalar** boş bırakılırsa bu madde belgeye hiç girmez._

[Ek açıklamalar]

### 8. Nüsha ve Teslim

İşbu dilekçe iki nüsha olarak düzenlenmiştir. Bir nüshası işverene teslim edilmiş, imzalı ve kayıt tarihli diğer nüshası tarafımda kalmıştır.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._
