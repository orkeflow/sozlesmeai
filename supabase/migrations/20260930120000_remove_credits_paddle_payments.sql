-- Kredi sistemi kaldırıldı, PDF ödemesi Paddle'a bağlandı (2026-09-30).
--
-- YENİ MODEL: taslak, düzenleme ve önizleme ücretsiz. Bir sözleşmenin İLK PDF'i
-- Paddle üzerinden ödenir; aynı sözleşmenin sonraki PDF'leri ücretsizdir. Paddle'dan
-- iade (refund/chargeback) gelirse o sözleşmenin ücretsiz PDF hakkı kapanır.
--
-- Bakiye, defter ve "kredi" birimi kalktı (sahip kararı 2026-09-30; canlıda 38 defter
-- satırı ve iki çalışma alanında toplam 15 birimlik bakiye bilinerek silindi).
--
-- Defterin taşıdığı İKİ görev yerini koruyor:
--   (1) AI işlemlerinin sözleşme başına sayacı  → public.contract_operation_runs
--   (2) "bu sözleşmenin PDF'i ödendi" kaydı     → public.contract_payments
-- ve yeni bir kayıt geliyor:
--   (3) ödeme öncesi cayma onayı                 → public.pdf_payment_consents

begin;

-- ── 1) AI işlem sayacı ──────────────────────────────────────────────────────
-- Append-only: bir çalıştırma geri alınmaz (token'lar yanmıştır). Sayaç kaynağı
-- llm_usage DEĞİL — telemetri usage gelmezse yazmaz ve eksik sayar.
create table public.contract_operation_runs (
  id              bigint generated always as identity primary key,
  workspace_id    uuid        not null references public.workspaces(id) on delete restrict,
  contract_id     uuid        not null,
  operation       text        not null,
  actor_id        uuid,
  idempotency_key text        unique,
  created_at      timestamptz not null default now()
);
create index contract_operation_runs_contract_op_idx
  on public.contract_operation_runs (contract_id, operation);
alter table public.contract_operation_runs enable row level security;

create policy contract_operation_runs_select on public.contract_operation_runs
  for select to authenticated
  using (workspace_id in (select private.workspace_ids_for_current_user()) or private.is_platform_admin());

create trigger contract_operation_runs_append_only
  before update or delete on public.contract_operation_runs
  for each statement execute function private.tg_append_only();
create trigger contract_operation_runs_no_truncate
  before truncate on public.contract_operation_runs
  for each statement execute function private.tg_append_only();

revoke all on public.contract_operation_runs from public, anon, authenticated;
grant select on public.contract_operation_runs to authenticated;

-- Açık sözleşmelerin kotası sıfırlanmasın: defterdeki AI çalıştırmaları taşınır.
insert into public.contract_operation_runs
  (workspace_id, contract_id, operation, actor_id, idempotency_key, created_at)
select cl.workspace_id, cl.contract_id, cl.reason, cl.actor_id, cl.idempotency_key, cl.created_at
from public.credit_ledger cl
where cl.entry_type = 'consume'
  and cl.contract_id is not null
  and cl.reason in ('ai_turn', 'interview_turn', 'draft_generate', 'risk_check',
                    'ai_suggest', 'ai_edit', 'manual_edit');

-- ── 2) İşlem politikası: operation_costs → operation_limits ─────────────────
alter table public.operation_costs rename to operation_limits;
alter policy operation_costs_select on public.operation_limits rename to operation_limits_select;
delete from public.operation_limits where operation = 'pdf_generate';
alter table public.operation_limits drop column credits;

-- Tek yazma yolu. SECURITY DEFINER: authenticated'ın tabloya INSERT'i yok.
-- Aynı anahtar ikinci kez gelirse sessizce geçer (ağ tekrarları).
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
  if private.current_workspace_role(v_workspace_id) not in ('admin', 'editor') then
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

-- Kota: imza aynı, sayaç yeni tablo. SECURITY DEFINER DEĞİL — RLS izolasyonu yapıyor.
-- `language sql` + nitelenmiş kolonlar: OUT adları 42702 tuzağı kurmasın.
create or replace function public.contract_operation_quota(
  p_contract_id uuid,
  p_operation text
)
returns table (used integer, quota integer, allowed boolean)
language sql
stable
set search_path to ''
as $function$
  select
    q.run_count                                                        as used,
    ol.per_contract_limit                                              as quota,
    (ol.per_contract_limit is null or q.run_count < ol.per_contract_limit) as allowed
  from public.operation_limits ol
  cross join lateral (
    select count(*)::integer
    from public.contract_operation_runs r
    where r.contract_id = p_contract_id
      and r.operation   = p_operation
  ) as q(run_count)
  where ol.operation = p_operation;
$function$;

-- ── 3) Sürüm yazımı: bakiye dönüşü kalktı ───────────────────────────────────
drop function public.create_contract_version(uuid, jsonb, public.contract_version_source, text);
create function public.create_contract_version(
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

  if private.current_workspace_role(v_workspace_id) not in ('admin', 'editor') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select coalesce(max(cv.version_no), 0) + 1 into v_next
  from public.contract_versions cv where cv.contract_id = p_contract_id;

  perform public.record_contract_operation(
    p_contract_id,
    case when p_source = 'manual' then 'manual_edit'
         when v_next = 1          then 'draft_generate'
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

-- ── 4) Ödemeler ─────────────────────────────────────────────────────────────
-- Kart bilgisi (tür, son dört hane) BİLEREK yok: Şartlar plans.p6 ve Gizlilik
-- processors.r5 "kart bilgisi Şirket tarafından işlenmez" diyor.
create table public.contract_payments (
  id                    uuid        primary key default gen_random_uuid(),
  workspace_id          uuid        not null references public.workspaces(id) on delete restrict,
  contract_id           uuid        not null,
  paddle_transaction_id text        not null unique,
  status                text        not null default 'paid' check (status in ('paid', 'refunded')),
  paid_at               timestamptz not null default now(),
  refunded_at           timestamptz,
  first_delivered_at    timestamptz,
  created_at            timestamptz not null default now()
);
create index contract_payments_contract_idx on public.contract_payments (contract_id, status);
alter table public.contract_payments enable row level security;
create policy contract_payments_select on public.contract_payments
  for select to authenticated
  using (workspace_id in (select private.workspace_ids_for_current_user()) or private.is_platform_admin());
revoke all on public.contract_payments from public, anon, authenticated;
grant select on public.contract_payments to authenticated;

-- ── 5) Cayma onayı ──────────────────────────────────────────────────────────
create table public.pdf_payment_consents (
  id                    uuid        primary key default gen_random_uuid(),
  user_id               uuid        not null,
  workspace_id          uuid        not null references public.workspaces(id) on delete restrict,
  contract_id           uuid        not null,
  policy_version        text        not null,
  consented_at          timestamptz not null default now(),
  paddle_transaction_id text
);
create index pdf_payment_consents_contract_idx on public.pdf_payment_consents (contract_id);
alter table public.pdf_payment_consents enable row level security;
create policy pdf_payment_consents_select on public.pdf_payment_consents
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_platform_admin());
revoke all on public.pdf_payment_consents from public, anon, authenticated;
grant select on public.pdf_payment_consents to authenticated;

-- Onay yalnızca oturumdaki kullanıcı adına ve yalnızca admin/editor olduğu bir
-- sözleşme için yazılır; checkout rotası ödeme penceresini bundan SONRA açar.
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
  if private.current_workspace_role(v_workspace_id) not in ('admin', 'editor') then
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

-- ── 6) Webhook RPC'leri (yalnızca service_role) ─────────────────────────────
-- İdempotent: aynı Paddle işlemi ikinci kez gelirse yeni satır yazılmaz.
-- Onay aynı sözleşmeye aitse işlem kimliği ona bağlanır.
create or replace function public.record_contract_payment(
  p_contract_id uuid,
  p_transaction_id text,
  p_consent_id uuid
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
  if p_transaction_id is null or length(p_transaction_id) = 0 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  insert into public.contract_payments (workspace_id, contract_id, paddle_transaction_id)
  values (v_workspace_id, p_contract_id, p_transaction_id)
  on conflict (paddle_transaction_id) do nothing;
  v_inserted := found;

  if p_consent_id is not null then
    update public.pdf_payment_consents pc
       set paddle_transaction_id = p_transaction_id
     where pc.id = p_consent_id
       and pc.contract_id = p_contract_id
       and pc.paddle_transaction_id is null;
  end if;

  if v_inserted then
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    values (v_workspace_id, null, 'pdf_paid', p_contract_id);
  end if;
  return v_inserted;
end $function$;
revoke execute on function public.record_contract_payment(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.record_contract_payment(uuid, text, uuid) to service_role;

-- İade/chargeback: ödeme 'refunded' olur, sözleşmenin ücretsiz PDF hakkı kapanır.
-- Bilinmeyen işlem → false (webhook 200 döner; bizim olmayan bir işlem olabilir).
create or replace function public.record_contract_refund(p_transaction_id text)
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

  if v_contract_id is null then
    return false;
  end if;
  insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
  values (v_workspace_id, null, 'pdf_refunded', v_contract_id);
  return true;
end $function$;
revoke execute on function public.record_contract_refund(text) from public, anon, authenticated;
grant execute on function public.record_contract_refund(text) to service_role;

-- İlk teslim anı: "PDF hiç indirilmedi" iade koşulunun kanıtı. Yalnızca bir kez yazılır.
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
     or private.current_workspace_role(v_workspace_id) not in ('admin', 'editor') then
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

-- Geçmişteki tek ödenmiş PDF taşınır: o sözleşmenin sonraki PDF'leri ücretsiz kalsın.
insert into public.contract_payments
  (workspace_id, contract_id, paddle_transaction_id, paid_at, first_delivered_at, created_at)
select cl.workspace_id, cl.contract_id, 'legacy:' || cl.id::text, cl.created_at, cl.created_at, cl.created_at
from public.credit_ledger cl
where cl.entry_type = 'consume'
  and cl.reason = 'pdf_generate'
  and cl.contract_id is not null;

-- ── 7) Etkinlik türleri: iki değer yeniden adlandırılır ─────────────────────
-- Bir enum değeri silinemez; yeniden adlandırma satırlara dokunmaz (değer OID ile
-- saklanır), append-only workspace_activity de bu yüzden etkilenmez. Tek geçmiş
-- satır bir PDF ödemesiydi — yeni adı ona doğru.
alter type public.activity_kind rename value 'credits_consumed' to 'pdf_paid';
alter type public.activity_kind rename value 'credits_granted'  to 'pdf_refunded';

-- ── 8) Admin istatistiği ────────────────────────────────────────────────────
drop function public.admin_usage_stats();
create function public.admin_usage_stats()
returns table (total_users bigint, total_workspaces bigint, total_contracts bigint,
               total_versions bigint, total_messages bigint, pdfs_paid bigint)
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if not private.is_platform_admin() then
    raise exception 'admin_usage_stats: yetkisiz';
  end if;

  return query select
    (select count(*) from public.profiles),
    (select count(*) from public.workspaces),
    (select count(*) from public.contracts),
    (select count(*) from public.contract_versions),
    (select count(*) from public.contract_messages),
    (select count(*) from public.contract_payments where status = 'paid');
end $function$;
revoke execute on function public.admin_usage_stats() from public, anon;
grant execute on function public.admin_usage_stats() to authenticated;

-- ── 9) Kredi nesneleri silinir ──────────────────────────────────────────────
drop function public.can_afford(uuid, text);
drop function public.consume_credits(uuid, text, uuid, text);
drop function public.refund_credits(uuid, text, text);
drop function public.grant_purchased_credits(uuid, integer, text, text);
drop function public.admin_add_credits(uuid, integer, text);
drop function public.recompute_workspace_credits(uuid);

-- Append-only tetikleyicileri tablo düşürülmeden hemen önce, AYNI transaction'da
-- kaldırılır (tablo zaten gidiyor; yeniden etkinleştirilecek bir şey kalmıyor).
drop trigger credit_ledger_append_only on public.credit_ledger;
drop trigger credit_ledger_no_truncate on public.credit_ledger;
drop trigger credit_ledger_apply_balance on public.credit_ledger;
drop function public.tg_credit_ledger_apply();
drop table public.credit_ledger;
drop table public.workspace_credits;
drop type public.credit_entry_type;

commit;
