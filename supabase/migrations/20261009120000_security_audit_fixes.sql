-- Güvenlik denetimi düzeltmeleri (2026-10-09, security-audit run-1).
--
-- 1) ROL KONTROLÜ ÜYE OLMAYANA AÇIKTI. Dört SECURITY DEFINER RPC
--    `if private.current_workspace_role(ws) not in ('admin','editor') then raise`
--    diyordu. current_workspace_role üye olmayan için NULL döner; `NULL not in (...)`
--    NULL'dır ve plpgsql IF NULL'ı false sayar → raise atlanır. Sözleşme UUID'ini
--    bilen (paylaşım linki alan herkes) kayıtlı her kullanıcı başkasının
--    sözleşmesine sürüm yazabiliyor, kotasını tüketebiliyor, ödenmiş PDF'ine
--    teslim damgası basabiliyordu. RLS politikaları olumlu `in (...)` biçimini
--    kullandığı için (NULL → ret) etkilenmiyordu. Yeni biçim:
--      if coalesce(private.current_workspace_role(ws) in ('admin','editor'), false) is not true
--    NULL'ı açıkça RET'e çevirir.
--
-- 2) KOTA ATOMİK DEĞİLDİ. contract_operation_quota kilitsiz bir sayım; sayaç satırı
--    sağlayıcı çağrısı BAŞARILI olduktan sonra yazılıyordu. N eşzamanlı istek N
--    sağlayıcı çağrısı yapıyor, başarısız/409 yolları hiç sayılmıyordu.
--    reserve_contract_operation sözleşme+işlem başına advisory lock altında sayar
--    ve satırı çağrıdan ÖNCE yazar. Sınır artık DENEMELERİ sayar: başarısız bir
--    çağrı da hakkı tüketir (token'lar yanmıştır).
--
-- 3) draft_generate YALNIZCA version_no = 1'e eşleniyordu. İlk sürümü elle/şablonla
--    yazılmış bir sözleşmede her /draft sınırsız `ai_edit` sayılıyordu. Artık
--    p_source = 'ai_draft' her zaman draft_generate'tir. Sınır 1 → 3: sınır
--    artık başarıyı değil denemeyi sayıyor ve başarısız bir opus çağrısından
--    sonra yeniden deneme mümkün kalmalı. /draft ayrıca sürüm varsa 409 döner,
--    yani en fazla bir başarılı taslak.
--
-- 4) ÖDEME custom_data'ya güveniyordu. record_contract_payment artık onay
--    satırının aynı sözleşmeye VE aynı kullanıcıya ait olmasını şart koşuyor ve
--    onayı atomik olarak tüketiyor; uymazsa 'consent_mismatch' ile reddeder.
--
-- 5) SİPARİŞTEN ÖNCE GELEN İADE kayboluyordu. record_contract_refund satırı yoksa
--    'refunded' durumunda bir iz (tombstone) yazar; sonradan gelen order_created
--    unique ref'e çarpar ve hak açmaz.
--
-- 6) contract_messages.content'e uzunluk sınırı (NOT VALID: yalnızca yeni satırlar).
--
-- Bu dosya yazıldı, UYGULANMADI. Uygulama: docs/supabase-ops.md (execute_sql +
-- elle schema_migrations satırı), ardından supabase/checks/security_assertions.sql.
-- Webhook (record_contract_payment / _refund imzaları) ve AI rotaları
-- (reserve_contract_operation) aynı dağıtımda bu migration'a bağlı.

begin;

-- ── 1) Rol kontrolleri ─────────────────────────────────────────────────────

create or replace function public.record_contract_operation(
  p_contract_id uuid,
  p_operation text,
  p_idempotency_key text default null
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
begin
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.operation_limits ol where ol.operation = p_operation) then
    raise exception 'unknown_operation' using errcode = '22023';
  end if;

  insert into public.contract_operation_runs
    (workspace_id, contract_id, operation, actor_id, idempotency_key)
  values (v_workspace_id, p_contract_id, p_operation, (select auth.uid()), p_idempotency_key)
  on conflict (idempotency_key) do nothing;
end $function$;
revoke execute on function public.record_contract_operation(uuid, text, text) from public, anon;
grant execute on function public.record_contract_operation(uuid, text, text) to authenticated;

create or replace function public.create_contract_version(
  p_contract_id uuid,
  p_sections jsonb,
  p_source public.contract_version_source,
  p_idempotency_key text default null
)
returns table (version_id uuid, version_no integer)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
  v_next    integer;
  v_id      uuid;
begin
  select c.workspace_id into v_workspace_id
  from public.contracts c where c.id = p_contract_id for update;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select coalesce(max(cv.version_no), 0) + 1 into v_next
  from public.contract_versions cv where cv.contract_id = p_contract_id;

  -- /draft aynı idempotency anahtarıyla reserve_contract_operation'ı ÖNCEDEN
  -- çağırır; buradaki kayıt o satıra çarpıp no-op olur (çift sayım yok).
  perform public.record_contract_operation(
    p_contract_id,
    case when p_source = 'manual'   then 'manual_edit'
         when p_source = 'ai_draft' then 'draft_generate'
         when v_next = 1            then 'draft_generate'
         else 'ai_edit' end,
    p_idempotency_key);

  insert into public.contract_versions
    (contract_id, version_no, sections, source, created_by)
  values (p_contract_id, v_next, p_sections, p_source, (select auth.uid()))
  returning id into v_id;

  update public.contracts set current_version_id = v_id where id = p_contract_id;

  return query select v_id, v_next;
end $function$;
revoke execute on function public.create_contract_version(uuid, jsonb, public.contract_version_source, text) from public, anon;
grant execute on function public.create_contract_version(uuid, jsonb, public.contract_version_source, text) to authenticated;

create or replace function public.record_pdf_consent(
  p_contract_id uuid,
  p_policy_version text
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
  v_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_policy_version is null or length(p_policy_version) = 0 or length(p_policy_version) > 32 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  insert into public.pdf_payment_consents (user_id, workspace_id, contract_id, policy_version)
  values ((select auth.uid()), v_workspace_id, p_contract_id, p_policy_version)
  returning id into v_id;
  return v_id;
end $function$;
revoke execute on function public.record_pdf_consent(uuid, text) from public, anon;
grant execute on function public.record_pdf_consent(uuid, text) to authenticated;

create or replace function public.mark_pdf_delivered(p_contract_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
begin
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null
     or coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  update public.contract_payments cp
     set first_delivered_at = now()
   where cp.contract_id = p_contract_id
     and cp.status = 'paid'
     and cp.first_delivered_at is null;
end $function$;
revoke execute on function public.mark_pdf_delivered(uuid) from public, anon;
grant execute on function public.mark_pdf_delivered(uuid) to authenticated;

-- ── 2) Atomik kota ayırma ──────────────────────────────────────────────────
-- Dönüş şekli contract_operation_quota ile aynı (used, quota, allowed): rotalar
-- aynı şemayla doğrular. allowed = true ise bu çağrının satırı YAZILMIŞTIR ve
-- `used` onu da sayar. Kilit transaction sonuna kadar tutulur; aynı sözleşme+işlem
-- için eşzamanlı ayırmalar sıraya girer.
create or replace function public.reserve_contract_operation(
  p_contract_id uuid,
  p_operation text,
  p_idempotency_key text
)
returns table (used integer, quota integer, allowed boolean)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
  v_limit   integer;
  v_count   integer;
begin
  if p_idempotency_key is null or length(p_idempotency_key) = 0 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  select ol.per_contract_limit into v_limit
  from public.operation_limits ol where ol.operation = p_operation;
  if not found then
    raise exception 'unknown_operation' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_contract_id::text || ':' || p_operation, 0));

  select count(*)::integer into v_count
  from public.contract_operation_runs r
  where r.contract_id = p_contract_id and r.operation = p_operation;

  if v_limit is not null and v_count >= v_limit then
    return query select v_count, v_limit, false;
    return;
  end if;

  insert into public.contract_operation_runs
    (workspace_id, contract_id, operation, actor_id, idempotency_key)
  values (v_workspace_id, p_contract_id, p_operation, (select auth.uid()), p_idempotency_key)
  on conflict (idempotency_key) do nothing;

  return query select v_count + 1, v_limit, true;
end $function$;
revoke execute on function public.reserve_contract_operation(uuid, text, text) from public, anon;
grant execute on function public.reserve_contract_operation(uuid, text, text) to authenticated;

-- ── 3) Taslak sınırı denemeyi sayar ────────────────────────────────────────
update public.operation_limits set per_contract_limit = 3 where operation = 'draft_generate';

-- ── 4) Ödeme onaya bağlanır ────────────────────────────────────────────────
-- İmza değişiyor (p_user_id eklendi) → eskisi düşürülür; webhook aynı dağıtımda
-- yeni imzayı çağırır.
drop function public.record_contract_payment(uuid, text, uuid);
create function public.record_contract_payment(
  p_contract_id uuid,
  p_transaction_id text,
  p_consent_id uuid,
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
  v_inserted boolean := false;
begin
  if p_transaction_id is null or length(p_transaction_id) = 0
     or p_consent_id is null or p_user_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  -- Onay: checkout rotasının bu kullanıcı için bu sözleşmeye yazdığı satır,
  -- henüz başka bir siparişe bağlanmamış (ya da bu siparişin tekrar teslimi).
  update public.pdf_payment_consents pc
     set paddle_transaction_id = p_transaction_id
   where pc.id = p_consent_id
     and pc.contract_id = p_contract_id
     and pc.user_id = p_user_id
     and (pc.paddle_transaction_id is null or pc.paddle_transaction_id = p_transaction_id);
  if not found then
    raise exception 'consent_mismatch' using errcode = '22023';
  end if;

  insert into public.contract_payments (workspace_id, contract_id, paddle_transaction_id)
  values (v_workspace_id, p_contract_id, p_transaction_id)
  on conflict (paddle_transaction_id) do nothing;
  v_inserted := found;

  if v_inserted then
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    values (v_workspace_id, null, 'pdf_paid', p_contract_id);
  end if;
  return v_inserted;
end $function$;
revoke execute on function public.record_contract_payment(uuid, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.record_contract_payment(uuid, text, uuid, uuid) to service_role;

-- ── 5) İade izi (tombstone) ────────────────────────────────────────────────
drop function public.record_contract_refund(text);
create function public.record_contract_refund(
  p_transaction_id text,
  p_contract_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
  v_contract_id uuid;
begin
  update public.contract_payments cp
     set status = 'refunded', refunded_at = now()
   where cp.paddle_transaction_id = p_transaction_id
     and cp.status = 'paid'
  returning cp.workspace_id, cp.contract_id into v_workspace_id, v_contract_id;

  if v_contract_id is not null then
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    values (v_workspace_id, null, 'pdf_refunded', v_contract_id);
    return true;
  end if;

  -- Ödeme satırı yok: sipariş henüz yazılmamış olabilir (ilk order_created 5xx
  -- aldı, tekrar denenecek). İz bırakılır ki o tekrar hak açmasın.
  if p_contract_id is not null
     and not exists (select 1 from public.contract_payments cp where cp.paddle_transaction_id = p_transaction_id) then
    select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
    if v_workspace_id is not null then
      insert into public.contract_payments
        (workspace_id, contract_id, paddle_transaction_id, status, refunded_at)
      values (v_workspace_id, p_contract_id, p_transaction_id, 'refunded', now())
      on conflict (paddle_transaction_id) do nothing;
    end if;
  end if;
  return false;
end $function$;
revoke execute on function public.record_contract_refund(text, uuid) from public, anon, authenticated;
grant execute on function public.record_contract_refund(text, uuid) to service_role;

-- ── 6) Sohbet mesajı uzunluğu ──────────────────────────────────────────────
-- NOT VALID: mevcut satırlar denetlenmez, yalnızca yeni/değişen satırlar.
-- 20000: kullanıcı mesajı rotada 4000'le sınırlı; asistan metni (cevap +
-- araç anlatımları) daha uzun olabilir ve rota onu 20000'de kesiyor
-- (MAX_PERSISTED_ASSISTANT_LENGTH). Doğrudan PostgREST eklemesi bunu aşamaz.
alter table public.contract_messages
  add constraint contract_messages_content_length check (char_length(content) <= 20000) not valid;

commit;
