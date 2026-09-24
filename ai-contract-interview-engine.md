<!--
RESTORED 2026-09-24. This file was added in cb8a260 and deleted in 134eb0a — a UI
commit ("tipografi token'larını cn'in birleştirmesinden koru, landing'i elden geçir"),
i.e. collaterally rather than deliberately. It is restored byte-identical from
`git show cb8a260:ai-contract-interview-engine.md`; everything below this comment is
the original text and must stay that way.

WHY IT MATTERS: src/lib/contracts/interview/* cites this document by name and by
section number — spec §7 (required/recommended/optional, fields.ts), §8 (inputType),
§9 (ranking, engine.ts + fields.ts), §11 (contradiction), §15 (question cap), §16
(readiness, engine.ts). While the file was missing, every one of those references was
dangling. Do not renumber the sections, and do not translate it: the §N references
are the contract between this document and the code.

SCOPE: this is the ENGINE spec and it is jurisdiction-agnostic — §13 asks which
country's law should govern and names no statute. The Turkish-law drafting procedure
is a separate document, docs/legal/drafting-flow.md.
-->

# AI Contract Interview Engine

## 1. Amaç

SözleşmeAI'de kullanıcı **"Yeni Sözleşme Oluştur"** dediğinde klasik ve uzun bir form doldurmak yerine yapay zekâ ile doğal bir sohbet üzerinden sözleşme oluşturulmasını sağlar.

Engine'in temel görevi:

1. Kullanıcının sözleşme amacını anlamak.
2. Sözleşme türünü otomatik tespit etmek.
3. Kullanıcının ilk mesajından mümkün olduğunca çok bilgiyi çıkarmak.
4. Eksik ve kritik bilgileri belirlemek.
5. Önceki cevaplara göre **dinamik olarak bir sonraki soruyu üretmek**.
6. Aynı bilgiyi tekrar sormamak.
7. Çelişkileri tespit etmek.
8. Gerekli bilgiler tamamlandığında görüşmeyi otomatik olarak bitirmek.
9. Yapılandırılmış Contract State üretmek.
10. Draft Engine'e güvenilir ve eksiksiz veri sağlamak.

> Engine sabit bir soru formu değildir. Sorular, konuşmanın mevcut durumuna göre dinamik olarak belirlenir.

---

# 2. Temel Akış

```text
KULLANICI
   |
   v
"Yeni Sözleşme Oluştur"
   |
   v
Intent / Contract Type Detection
   |
   v
Contract Type Registry
   |
   v
Fact Extraction
   |
   v
Missing Field Analysis
   |
   v
Question Ranking
   |
   v
TEK SORU
   |
   v
KULLANICI CEVABI
   |
   v
Fact Extraction + Validation
   |
   v
Contract State Update
   |
   +----------------------+
   |                      |
   | Eksik kritik bilgi   | Yeterli
   v                      v
Yeni soru             Draft Engine
                           |
                           v
                      SÖZLEŞME TASLAĞI
                           |
                           v
                       Edit Engine
                           |
                           v
                    Validation Engine
                           |
                           v
                     Finalization
```

---

# 3. Ana Tasarım İlkeleri

## 3.1 Bir seferde tek önemli soru

Engine mümkün olduğunca kullanıcıya tek soru sormalıdır.

Kötü:

> Tarafların adları, adresleri, ücret, tarih, ödeme yöntemi ve teslim süresini girin.

İyi:

> Hizmeti kim sağlayacak?

Sonraki soru önceki cevaba göre belirlenir.

---

## 3.2 Bilinen bilgiyi tekrar sorma

Kullanıcı:

> Ahmet olarak ABC Ltd.'ye 5.000 USD karşılığında mobil uygulama geliştireceğim ve 60 günde teslim edeceğim.

dediğinde Engine şu bilgileri çıkarmalıdır:

```json
{
  "provider": "Ahmet",
  "client": "ABC Ltd.",
  "service_description": "mobil uygulama geliştirme",
  "price": {
    "amount": 5000,
    "currency": "USD"
  },
  "delivery_terms": {
    "duration": 60,
    "unit": "days"
  }
}
```

Bu nedenle bu bilgiler tekrar sorulmamalıdır.

---

## 3.3 En az soru

Amaç maksimum soru sormak değil, gerekli bilgiyi minimum soru ile tamamlamaktır.

Örneğin kullanıcı ilk mesajında 6 alanı verdiyse Engine sadece kalan kritik alanları sormalıdır.

---

## 3.4 Dinamik dallanma

Soru ağacı sözleşme türüne ve önceki cevaplara göre değişmelidir.

Örnek:

```text
Kira sözleşmesi
      |
      +-- Konut
      |     |
      |     +-- Aylık kira
      |     +-- Depozito
      |     +-- Aidat
      |
      +-- İşyeri
            |
            +-- Kullanım amacı
            +-- Ticari faaliyet
            +-- Ruhsat / izinler
```

---

# 4. Contract Interview State

Her görüşmenin kalıcı bir state'i bulunmalıdır.

```ts
interface ContractInterviewState {
  sessionId: string;

  status:
    | "discovering"
    | "interviewing"
    | "ready_for_draft"
    | "drafting"
    | "draft_ready"
    | "finalizing"
    | "completed";

  contractType: string | null;

  contractTypeConfidence: number;

  jurisdiction: {
    country: string | null;
    state: string | null;
    city: string | null;
  };

  parties: Party[];

  facts: Record<string, unknown>;

  missingFields: FieldRequirement[];

  ambiguities: Ambiguity[];

  assumptions: Assumption[];

  userPreferences: {
    language: string;
    tone?: string;
    detailLevel?: string;
  };

  interview: {
    questionCount: number;
    lastQuestion: string | null;
    askedFields: string[];
    answeredFields: string[];
  };

  readiness: {
    score: number;
    blockers: string[];
    warnings: string[];
  };
}
```

---

# 5. Party Model

```ts
interface Party {
  id: string;

  role: string;

  type:
    | "individual"
    | "company"
    | "organization";

  name: string | null;

  email: string | null;

  address: string | null;

  country: string | null;

  taxId?: string | null;

  metadata: Record<string, unknown>;
}
```

Örnek:

```json
{
  "parties": [
    {
      "id": "party_a",
      "role": "service_provider",
      "type": "individual",
      "name": "Ahmet"
    },
    {
      "id": "party_b",
      "role": "client",
      "type": "company",
      "name": "ABC Ltd."
    }
  ]
}
```

---

# 6. Contract Type Registry

Sözleşme türleri merkezi bir registry üzerinden yönetilmelidir.

Önerilen yapı:

```text
contracts/
├── service/
│   ├── schema.json
│   ├── interview.md
│   └── rules.md
│
├── freelance/
│   ├── schema.json
│   ├── interview.md
│   └── rules.md
│
├── nda/
│   ├── schema.json
│   ├── interview.md
│   └── rules.md
│
├── lease/
│   ├── schema.json
│   ├── interview.md
│   └── rules.md
│
├── employment/
│   ├── schema.json
│   ├── interview.md
│   └── rules.md
│
└── software-development/
    ├── schema.json
    ├── interview.md
    └── rules.md
```

Her contract type:

- gerekli alanları,
- önerilen alanları,
- opsiyonel alanları,
- soru kurallarını,
- validasyon kurallarını,
- varsayılanları

tanımlar.

---

# 7. Required / Recommended / Optional

Her alan aynı öneme sahip değildir.

### Required

Taslak üretmek için zorunlu.

Örnek:

```text
Taraflar
Sözleşme konusu
Ücret
Ödeme şartları
Süre
```

### Recommended

Sözleşmenin kalitesini artırır fakat her zaman görüşmeyi bloke etmez.

Örnek:

```text
Fikri mülkiyet
Gizlilik
Sorumluluk
Fesih
Uyuşmazlık çözümü
```

### Optional

Kullanıcı vermediyse sorulması gerekmeyebilir.

Örnek:

```text
Telefon numarası
Ek iletişim bilgileri
Opsiyonel metadata
```

---

# 8. Dynamic Question Generator

Engine her turda şu işlemi yapmalıdır:

```text
CURRENT STATE
     |
     +-- Contract type
     +-- Known facts
     +-- Required fields
     +-- Missing fields
     +-- Ambiguities
     +-- Previous questions
     |
     v
Question Ranking
     |
     v
Next Best Question
```

Model:

```ts
interface QuestionCandidate {
  field: string;

  importance:
    | "critical"
    | "high"
    | "medium"
    | "low";

  reason: string;

  question: string;

  inputType:
    | "text"
    | "number"
    | "currency"
    | "date"
    | "single_select"
    | "multi_select"
    | "boolean";
}
```

---

# 9. Question Ranking

Önerilen öncelik:

```text
1. Critical blockers
2. High importance legal/business fields
3. Contradictions
4. Ambiguous information
5. Recommended fields
6. Optional fields
```

Örneğin:

```text
payment_terms       critical
termination         high
ip_ownership        high
confidentiality     medium
company_phone       low
```

Engine önce:

```text
payment_terms
```

alanını tamamlamalıdır.

`company_phone` gibi düşük öncelikli alanlar taslağı bloke etmemelidir.

---

# 10. Fact Extraction

Kullanıcının her cevabı yapılandırılmış bilgiye çevrilmelidir.

Örnek kullanıcı cevabı:

> Ödemeyi %50 peşin, kalan %50'yi uygulama teslim edildiğinde istiyorum. Teslim süresi 45 gün.

Çıktı:

```json
{
  "payment_terms": {
    "type": "milestone",
    "initial_percentage": 50,
    "final_percentage": 50,
    "final_trigger": "delivery"
  },
  "delivery_terms": {
    "duration": 45,
    "unit": "days"
  }
}
```

Tek cevap birden fazla alanı doldurabilir.

---

# 11. Contradiction Detection

Engine çelişkileri tespit etmelidir.

Örnek:

İlk cevap:

> Teslim 30 gün.

Sonraki cevap:

> Teslim 45 gün olacak.

State:

```json
{
  "ambiguities": [
    {
      "type": "contradiction",
      "fields": [
        "delivery_terms.duration"
      ],
      "values": [30, 45]
    }
  ]
}
```

Engine:

> Teslim süresi konusunda iki farklı bilgi verdiniz. Sözleşmede 30 gün mü, 45 gün mü olmasını istersiniz?

şeklinde netleştirmelidir.

---

# 12. Assumption Engine

Engine bilgi uydurmamalıdır.

Fakat kullanıcı için makul ve zararsız varsayımlar yapılabiliyorsa bunları açıkça işaretleyebilir.

```ts
interface Assumption {
  field: string;

  value: unknown;

  reason: string;

  requiresConfirmation: boolean;
}
```

Örneğin:

```json
{
  "field": "language",
  "value": "tr",
  "reason": "User is communicating in Turkish",
  "requiresConfirmation": false
}
```

Hukuki açıdan kritik bir alan için sessiz varsayım yapılmamalıdır.

---

# 13. Jurisdiction Engine

Gerektiğinde uygulanacak hukuk ve yargı yeri sorulmalıdır.

Örneğin:

> Bu sözleşmenin hangi ülke hukukuna tabi olmasını istiyorsunuz?

Ancak kullanıcı daha önce:

> İstanbul'daki şirketim ile Almanya'daki müşteri arasında...

dediyse bu bilgi state'e çıkarılmalıdır.

Engine aynı bilgiyi tekrar sormamalıdır.

---

# 14. Business Questions / Legal Questions

Sorular iki ana kategoriye ayrılabilir.

## Business

```text
Ne hizmet verilecek?
Ücret ne kadar?
Ödeme nasıl yapılacak?
Teslim ne zaman?
Sözleşme süresi ne kadar?
```

## Legal

```text
Fikri mülkiyet kime ait?
Gizlilik olacak mı?
Fesih şartları nedir?
Sorumluluk sınırı var mı?
Uyuşmazlık nasıl çözülecek?
Hangi hukuk uygulanacak?
```

Önce temel ticari bilgiler, ardından kritik hukuki bilgiler tamamlanabilir.

---

# 15. Maximum Interview Questions

Engine gereksiz sonsuz görüşmeye girmemelidir.

Öneri:

```ts
const MAX_INTERVIEW_QUESTIONS = 12;
```

Bu bir zorunlu soru sayısı değildir.

Bilgi 4 soruda tamamlandıysa 4. sorudan sonra taslağa geçilir.

12'ye ulaşıldığında hâlâ kritik bilgiler eksikse Engine:

- eksik bilgileri özetler,
- neden gerekli olduklarını açıklar,
- kullanıcıya devam seçeneği sunar.

---

# 16. Readiness Engine

Taslağa geçmeden önce:

```ts
interface Readiness {
  score: number;

  requiredComplete: boolean;

  blockers: string[];

  warnings: string[];
}
```

Örnek:

```text
Readiness: 92%

Required
✓ Parties
✓ Contract type
✓ Service
✓ Price
✓ Payment
✓ Delivery

Warnings
! IP ownership not explicitly specified
! Confidentiality not specified
```

Eğer eksik alan sadece düşük öncelikliyse:

```json
{
  "ready": true
}
```

olabilir.

---

# 17. Structured LLM Output

LLM'den yalnızca düz metin alınmamalıdır.

Interview Engine cevabı:

```json
{
  "action": "ASK_QUESTION",

  "question": {
    "text": "Ödeme nasıl yapılacak?",
    "field": "payment_terms",
    "inputType": "single_select"
  },

  "extractedFacts": {},

  "missingFields": [
    "payment_terms",
    "termination"
  ],

  "readiness": {
    "ready": false,
    "score": 0.71
  }
}
```

Taslağa hazır olduğunda:

```json
{
  "action": "GENERATE_DRAFT",

  "readiness": {
    "ready": true,
    "score": 0.96
  },

  "contract": {
    "type": "freelance_service_agreement"
  }
}
```

---

# 18. Interview Engine ≠ Draft Engine

Bu iki görev ayrılmalıdır.

```text
              CONTRACT ORCHESTRATOR
                       |
          +------------+------------+
          |                         |
          v                         v
 INTERVIEW ENGINE              DRAFT ENGINE
          |                         |
          v                         v
 Contract State             Contract Document
```

Interview Engine:

> Hangi bilgiler eksik?

Draft Engine:

> Bu bilgilerle sözleşme nasıl yazılmalı?

---

# 19. Edit Engine

Taslak oluşturulduktan sonra kullanıcı tekrar interview'a dönmek zorunda değildir.

Örneğin:

> Fiyatı 5.000 dolardan 7.500 dolara çıkar.

Engine:

```json
{
  "operation": "UPDATE_FIELD",

  "field": "price.amount",

  "oldValue": 5000,

  "newValue": 7500
}
```

Sadece ilgili bölümler yeniden oluşturulabilir.

---

# 20. Clause Addition

Kullanıcı:

> Bir de gizlilik maddesi ekle.

dediğinde:

```text
Draft
  |
  v
Edit Intent Detection
  |
  v
Identify Clause
  |
  v
Generate Clause
  |
  v
Merge
  |
  v
Validate
```

---

# 21. AI Provider Abstraction

AI sağlayıcısı doğrudan Interview Engine'e gömülmemelidir.

```ts
interface AIProvider {
  chat(): Promise<AIResponse>;

  extractFacts(): Promise<FactExtraction>;

  generateQuestion(): Promise<Question>;

  generateDraft(): Promise<ContractDraft>;

  editDraft(): Promise<ContractDraft>;

  validateDraft(): Promise<ValidationResult>;
}
```

Önerilen yapı:

```text
providers/
├── groq.ts
├── anthropic.ts
└── fallback.ts
```

Böylece sağlayıcı değiştirilebilir.

---

# 22. Free Draft Architecture

SözleşmeAI için taslak oluşturma aşaması ücretsiz AI/API katmanında çalışabilir.

```text
FREE USER
    |
    v
Contract Discovery
    |
    v
Interview
    |
    v
Fact Extraction
    |
    v
Draft Generation
    |
    v
Draft Editing
    |
    v
Preview
    |
    v
FINAL CONTRACT
    |
    v
Paid / Entitlement Gate
```

Amaç kullanıcıya ödeme yapmadan önce ürünün değerini göstermektir.

---

# 23. AI Prompt Architecture

Tek dev prompt yerine katmanlı prompt sistemi kullanılmalıdır.

```text
SYSTEM
 |
 +-- Core Interview Rules
 |
 +-- Contract Type Rules
 |
 +-- Jurisdiction Rules
 |
 +-- Question Strategy
 |
 +-- Validation Rules
 |
 +-- Output JSON Schema
```

Ana Interview Engine sistem prompt'u:

```text
You are the Contract Interview Engine for SozlesmeAI.

Your job is NOT to immediately write the contract.

Your job is to determine what information is necessary
to create a complete and coherent contract.

Rules:

1. Understand the user's intent.
2. Detect the contract type.
3. Extract every fact already provided.
4. Never ask for information that is already known.
5. Ask only one important question at a time.
6. Prefer questions that unblock contract generation.
7. Adapt subsequent questions to previous answers.
8. Detect contradictions.
9. Distinguish required, recommended and optional information.
10. Never invent facts.
11. Use assumptions only when safe and explicitly mark them.
12. Ask for confirmation when an assumption is legally significant.
13. Stop interviewing when sufficient information exists.
14. Return structured JSON.
15. Do not provide definitive legal advice.
16. Do not claim that a clause is legally valid in every jurisdiction.
17. Preserve user-provided facts accurately.
```

---

# 24. Legal Safety

Sistem:

```text
AI Contract Generator
        ≠
Lawyer
```

ayrımını korumalıdır.

AI:

- hukuki gerçek uydurmamalı,
- kesin geçerlilik iddiasında bulunmamalı,
- kullanıcı tarafından verilmemiş kritik bilgileri icat etmemeli,
- belirsiz hukuki konularda uygun uyarı üretmelidir.

---

# 25. Conversation Example

### Kullanıcı

> Yeni bir freelance yazılım geliştirme sözleşmesi yapmak istiyorum. Ben Ahmet, müşteri ABC Ltd. Uygulama 60 günde teslim edilecek ve toplam ücret 5.000 USD.

### Engine

Bilgileri çıkarır:

```json
{
  "contractType": "software_development_agreement",
  "provider": "Ahmet",
  "client": "ABC Ltd.",
  "service": "software development",
  "price": {
    "amount": 5000,
    "currency": "USD"
  },
  "delivery": {
    "duration": 60,
    "unit": "days"
  }
}
```

### Sonraki soru

> Ödeme nasıl yapılacak?

### Kullanıcı

> %50 peşin, %50 teslimde.

### Engine

```json
{
  "payment_terms": {
    "initial_percentage": 50,
    "final_percentage": 50,
    "final_trigger": "delivery"
  }
}
```

Sonraki kritik soru:

> Uygulamanın fikri mülkiyet hakları ödeme tamamlandıktan sonra müşteriye mi devredilecek?

### Kullanıcı

> Evet.

Engine bunu state'e ekler ve başka kritik bilgi yoksa:

> Gerekli bilgileri tamamladık. Sözleşme taslağınızı hazırlıyorum.

diyebilir.

---

# 26. Backend Service Structure

Önerilen production yapısı:

```text
src/
├── modules/
│   └── contract/
│       ├── interview/
│       │   ├── interview-engine.ts
│       │   ├── question-generator.ts
│       │   ├── fact-extractor.ts
│       │   ├── readiness-engine.ts
│       │   ├── ambiguity-detector.ts
│       │   └── types.ts
│       │
│       ├── contracts/
│       │   ├── registry.ts
│       │   ├── schema-loader.ts
│       │   └── types.ts
│       │
│       ├── draft/
│       │   ├── draft-engine.ts
│       │   └── draft-validator.ts
│       │
│       ├── edit/
│       │   ├── edit-engine.ts
│       │   └── clause-engine.ts
│       │
│       └── orchestrator/
│           └── contract-orchestrator.ts
│
└── ai/
    ├── providers/
    │   ├── groq.ts
    │   ├── anthropic.ts
    │   └── fallback.ts
    └── ai-provider.ts
```

---

# 27. Database State

Görüşme state'i kalıcı olarak tutulmalıdır.

Önerilen tablolar:

```text
contract_sessions
contract_facts
contract_parties
contract_questions
contract_answers
contract_drafts
contract_revisions
contract_events
```

Örneğin:

```text
contract_sessions
-----------------
id
user_id
contract_type
status
readiness_score
created_at
updated_at
```

```text
contract_facts
--------------
id
session_id
field
value
source
confidence
created_at
updated_at
```

`source`:

```text
user
ai_extraction
user_confirmation
system_default
```

olabilir.

---

# 28. Event Log

Debug ve kalite analizi için event sistemi kullanılmalıdır.

Örnek:

```text
CONTRACT_STARTED
CONTRACT_TYPE_DETECTED
FACT_EXTRACTED
QUESTION_GENERATED
QUESTION_ANSWERED
CONTRADICTION_DETECTED
FACT_CONFIRMED
INTERVIEW_COMPLETED
DRAFT_GENERATED
DRAFT_EDITED
DRAFT_VALIDATED
FINAL_CONTRACT_CREATED
```

Bu ileride AI kalitesini ölçmek için çok değerlidir.

---

# 29. Ölçülmesi gereken metrikler

Production'da şu metrikleri tut:

```text
Average questions / contract
Average turns / contract
Draft completion rate
Interview abandonment rate
Fact extraction accuracy
Contradiction rate
Average AI latency
AI cost / contract
Draft regeneration rate
User correction rate
Finalization conversion rate
```

Özellikle:

> **Average questions per completed contract**

çok önemli bir KPI olacaktır.

Hedef:

```text
< 8 soru
```

ile başlamak ve gerçek veriye göre optimize etmek mantıklıdır.

---

# 30. Nihai Engine Kararı

SözleşmeAI'nin ana deneyimi şu olmalıdır:

```text
                    YENİ SÖZLEŞME
                          |
                          v
                 "Ne oluşturmak
                    istiyorsunuz?"
                          |
                          v
                   AI ANLAR
                          |
                          v
             BİLGİLERİ ÇIKARIR
                          |
                          v
                EKSİKLERİ BULUR
                          |
                          v
              EN İYİ SORUYU SEÇER
                          |
                          v
                    KULLANICI
                          |
                          v
                 STATE GÜNCELLENİR
                          |
                    ┌─────┴─────┐
                    |           |
                  Eksik       Tamam
                    |           |
                    v           v
                Yeni soru    TASLAK
                                |
                                v
                           KULLANICI
                           DÜZENLEMESİ
                                |
                                v
                           FİNALİZE ET
```

## Temel ürün prensibi

> **SözleşmeAI kullanıcıya form doldurtmaz; kullanıcıyla konuşarak sözleşme için gerekli bilgileri toplar.**

Bu mimari, ileride onlarca farklı sözleşme türünü desteklemek için de uygundur. Yeni bir sözleşme türü eklemek için tüm Interview Engine'i değiştirmek yerine ilgili `schema + interview rules + validation rules` eklenebilir.
