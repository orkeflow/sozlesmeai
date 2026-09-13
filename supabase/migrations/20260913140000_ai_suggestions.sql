-- AI madde önerisi (/api/contracts/[id]/suggest) — iki küçük şema dokunuşu.
--
-- Bu özellik için YENİ TABLO YOK. Öneriler kalıcılaşmaz: üretilir, kullanıcı
-- ya taslağa ekler (o zaman zaten create_contract_version ile bir sürüm
-- olurlar) ya da yoksayar. Ömrü tek ekran oturumu olan veri için RLS +
-- grant + tip üretimi + security_assertions maliyeti haksız olurdu.

-- ── 1) Telemetri üçüncü görevi tanısın ──────────────────────────────────────
-- llm_usage.operation, 20260913120000'de inline CHECK ile ('turn','review')
-- olarak sabitlenmişti; Postgres bu kısıta llm_usage_operation_check adını
-- verir. Telemetri hâlâ append-only DEĞİL (bilerek: budanabilir kalmalı).
alter table public.llm_usage drop constraint llm_usage_operation_check;

alter table public.llm_usage add constraint llm_usage_operation_check
  check (operation in ('turn', 'review', 'suggest'));

-- ── 2) İşlem maliyeti ───────────────────────────────────────────────────────
-- 0 kredi — ücret yalnızca PDF'te düşer (20260910120000_pay_as_you_go).
-- is_placeholder = false: bu bir ürün kararı, yer tutucu değil. Maliyet 0 olsa
-- da consume_credits bir `amount = 0` defter satırı yazar (denetim sürekliliği).
insert into public.operation_costs (operation, credits, is_placeholder)
values ('ai_suggest', 0, false)
on conflict (operation) do nothing;
