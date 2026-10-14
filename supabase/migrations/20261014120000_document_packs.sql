-- Belge paketleri (2026-10-14, Txt.md Faz 2 — sahibin kararları).
--
-- Model: "tek belge" (bir sözleşmenin ilk PDF'i, PRICE_PDF_TRY) aynen kalır.
-- Yanına PAKET gelir: çalışma alanına N belge hakkı yazan ayrı bir satın alım
-- (Başlangıç 5, Profesyonel 20 — adetler src/lib/billing/price.ts
-- DOCUMENT_PACKS'te; burada kopyası YOK, webhook ödeme anında yazar).
-- Bir sözleşmenin ilk PDF'inde havuzdan 1 belge düşer: bu, o sözleşme için bir
-- contract_payments satırının yazılmasıdır (pack_id dolu). PDF kapısı, teslim
-- kaydı ve sözleşme ödemelerinin saklama kuralı DEĞİŞMEZ.
--
-- Sahibin kararları: "kredi" yok, birim belge; belge hakkı SÜRESİZ; satın
-- almadan 14 gün içinde orantılı iade (operatör Lemon Squeezy'de kısmi iade
-- yapar → kullanılmamış belgeler kapanır). docs/billing.md "Document packs".
--
-- Saklama (Gizlilik Politikası `retention` tablosu bu satırları yazar; biri
-- değişirse metin de değişir — docs/privacy-retention-ux.md §4):
--
--   document_packs (ödenmemiş niyet)   30 gün (pdf_payment_consents ile aynı süre)
--   document_packs (ödenmiş)           kendisinden harcanmış ödeme satırı kalmamışsa ve
--                                      kalan belgesi yoksa / iade edilmişse / hesap
--                                      kapatılmışsa: son paket olayından 3 yıl
--                                      (kalan belgesi olan açık hesabın paketi silinmez)
--
-- 1) public.document_packs. `pending` satır checkout'tan ÖNCE yazılan NİYET
--    satırıdır (pdf_payment_consents'in paket karşılığı): webhook custom_data'ya
--    değil bu satıra bağlanır; kullanıcı ve paket kodu tutmazsa 'pack_mismatch'.
--    Alıcının checkout[custom] ile oynaması hak açmaz (20261009120000 kalıbı).
--    Yazma politikası yok; yazan tek yol bu dosyadaki RPC'ler.
--    Niyet satırı aynı zamanda SATIN ALMA ÖNCESİ BİLGİLENDİRME ONAYININ kaydıdır
--    (consented_at + consent_policy_version; MSY m. 7/1, /lawyer
--    2026-10-14-belge-paketleri.md Q3): onay kutusu işaretlenmeden checkout
--    rotası satır yazmaz.
--
-- 2) contract_payments.pack_id + "sözleşme başına tek paid satır" kısmi unique
--    index'i. UYGULAMADAN ÖNCE canlıda şunun 0 satır döndüğü doğrulanır:
--      select contract_id from public.contract_payments
--       where status = 'paid' group by contract_id having count(*) > 1;
--
-- 3) record_contract_payment: sözleşmenin BAŞKA bir siparişle zaten 'paid'
--    satırı varsa (bir belge harcandı, ardından tek belge siparişi de geldi)
--    'already_paid'. Webhook bunu 200 + hata günlüğüyle karşılar (mükerrer
--    ödeme, operatör iade eder). Bu olmadan yeni index 23505 verir ve webhook
--    sonsuza dek 500 döner.
--
-- 4) RPC'ler: create_pack_intent, spend_pack_document (authenticated, rol
--    kontrollü), record_pack_purchase, record_pack_refund (yalnızca
--    service_role), workspace_document_balance (invoker, RLS ile).
--
-- 5) private.purge_expired_records iki kural kazanır (yukarıdaki süreler).
--
-- Bu dosya yazıldı, UYGULANMADI. Uygulama: docs/supabase-ops.md (execute_sql +
-- elle schema_migrations satırı), ardından supabase/checks/security_assertions.sql.
-- Webhook (record_pack_*), PDF rotası (workspace_document_balance) ve
-- spend-document rotası aynı dağıtımda bu migration'a bağlı.

begin;

-- ── 1) Paket tablosu ──────────────────────────────────────────────────────
create table public.document_packs (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  user_id      uuid not null,
  pack_code    text not null check (pack_code in ('starter', 'pro')),
  -- Alım anındaki adet; niyet satırında (ve ödenmeden gelen iadenin izinde) null.
  documents    int,
  used         int not null default 0,
  order_ref    text unique,
  status       text not null default 'pending'
               check (status in ('pending', 'paid', 'partially_refunded', 'refunded')),
  -- Satın alma öncesi bilgilendirme onayı (Ayarlar'daki kutu): ne zaman ve
  -- hangi metin sürümüne (PDF_CONSENT_POLICY_VERSION) verildi.
  consented_at           timestamptz not null default now(),
  consent_policy_version text not null check (length(consent_policy_version) > 0),
  created_at   timestamptz not null default now(),
  paid_at      timestamptz,
  refunded_at  timestamptz,
  last_used_at timestamptz,
  constraint document_packs_documents_check
    check ((documents is null and status in ('pending', 'refunded')) or documents > 0),
  constraint document_packs_used_check
    check (used >= 0 and (documents is null or used <= documents))
);
create index document_packs_workspace_idx on public.document_packs (workspace_id, status);

alter table public.document_packs enable row level security;
create policy document_packs_select on public.document_packs
  for select to authenticated
  using (workspace_id in (select private.workspace_ids_for_current_user()) or private.is_platform_admin());
revoke all on public.document_packs from public, anon, authenticated;
grant select on public.document_packs to authenticated;

-- ── 2) Ödeme satırı paketi taşır; sözleşme başına tek paid satır ─────────
alter table public.contract_payments
  add column pack_id uuid references public.document_packs(id) on delete restrict;
create index contract_payments_pack_idx on public.contract_payments (pack_id) where pack_id is not null;
create unique index contract_payments_one_paid_idx on public.contract_payments (contract_id) where status = 'paid';

-- ── 3) Tek belge ödemesi: sözleşme zaten ödenmişse açıkça reddet ─────────
create or replace function public.record_contract_payment(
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

  -- spend_pack_document ile aynı kilit: aynı sözleşmeye eşzamanlı bir paket
  -- harcaması ile bu sipariş, "tek paid satır" index'inde 23505'e düşmesin.
  perform pg_advisory_xact_lock(hashtextextended('document_packs:' || v_workspace_id::text, 0));

  -- Sözleşme başka bir yoldan (paketten harcama ya da başka sipariş) zaten
  -- ödenmiş: bu sipariş mükerrer ödemedir. Onay bağlaması da geri alınır.
  if exists (select 1 from public.contract_payments cp
              where cp.contract_id = p_contract_id
                and cp.status = 'paid'
                and cp.paddle_transaction_id <> p_transaction_id) then
    raise exception 'already_paid' using errcode = '22023';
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

-- ── 4a) Paket niyeti (checkout'tan önce) ──────────────────────────────────
create or replace function public.create_pack_intent(
  p_workspace_id uuid,
  p_pack_code text,
  p_policy_version text
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
begin
  if (select auth.uid()) is null
     or coalesce(private.current_workspace_role(p_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_pack_code is null or p_pack_code not in ('starter', 'pro')
     or p_policy_version is null or length(p_policy_version) = 0 or length(p_policy_version) > 32 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  insert into public.document_packs (workspace_id, user_id, pack_code, consent_policy_version)
  values (p_workspace_id, (select auth.uid()), p_pack_code, p_policy_version)
  returning id into v_id;
  return v_id;
end $function$;
revoke execute on function public.create_pack_intent(uuid, text, text) from public, anon;
grant execute on function public.create_pack_intent(uuid, text, text) to authenticated;

-- ── 4b) Paket ödemesi (webhook) ───────────────────────────────────────────
-- true: paket bu çağrıda ödendi. false: tekrar teslim ya da iade izi (hak açmaz).
create or replace function public.record_pack_purchase(
  p_order_ref text,
  p_pack_id uuid,
  p_user_id uuid,
  p_pack_code text,
  p_documents int
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_pack public.document_packs%rowtype;
begin
  if p_order_ref is null or length(p_order_ref) = 0 or p_pack_id is null or p_user_id is null
     or p_pack_code is null or p_documents is null or p_documents <= 0 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select * into v_pack from public.document_packs dp where dp.id = p_pack_id for update;
  if not found
     or v_pack.user_id <> p_user_id
     or v_pack.pack_code <> p_pack_code
     or (v_pack.order_ref is not null and v_pack.order_ref <> p_order_ref)
     or exists (select 1 from public.document_packs o
                 where o.order_ref = p_order_ref and o.id <> p_pack_id) then
    raise exception 'pack_mismatch' using errcode = '22023';
  end if;

  if v_pack.status <> 'pending' then
    return false;
  end if;

  update public.document_packs
     set status = 'paid', documents = p_documents, order_ref = p_order_ref, paid_at = now()
   where id = p_pack_id;
  return true;
end $function$;
revoke execute on function public.record_pack_purchase(text, uuid, uuid, text, int) from public, anon, authenticated;
grant execute on function public.record_pack_purchase(text, uuid, uuid, text, int) to service_role;

-- ── 4c) Paket iadesi (webhook) ────────────────────────────────────────────
-- Tam iade: paket ve ondan açılmış PDF hakları kapanır. Kısmi iade (orantılı
-- iadenin normal yolu): kullanılmamış belgeler kapanır, harcananlar kalır.
-- Sipariş henüz yazılmamışsa: TAM iadede niyet satırı 'refunded' iz olur ve
-- sonradan gelen order_created hak açmaz; KISMİ iadede 'order_not_found'
-- yükseltilir (webhook 500 → Lemon Squeezy tekrar dener, order_created önce
-- yazılır) — yoksa kısmi iade ödenmiş paketi tümden silerdi.
create or replace function public.record_pack_refund(
  p_order_ref text,
  p_full boolean,
  p_pack_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_pack public.document_packs%rowtype;
begin
  if p_order_ref is null or length(p_order_ref) = 0 or p_full is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select * into v_pack from public.document_packs dp where dp.order_ref = p_order_ref for update;
  if not found then
    if not p_full then
      raise exception 'order_not_found' using errcode = 'P0002';
    end if;
    if p_pack_id is not null then
      update public.document_packs
         set status = 'refunded', refunded_at = now(), order_ref = p_order_ref
       where id = p_pack_id and status = 'pending' and order_ref is null;
    end if;
    return false;
  end if;

  if p_full then
    if v_pack.status = 'refunded' then
      return false;
    end if;
    update public.document_packs set status = 'refunded', refunded_at = now() where id = v_pack.id;
    with revoked as (
      update public.contract_payments cp
         set status = 'refunded', refunded_at = now()
       where cp.pack_id = v_pack.id and cp.status = 'paid'
      returning cp.workspace_id, cp.contract_id
    )
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    select r.workspace_id, null, 'pdf_refunded', r.contract_id from revoked r;
    return true;
  end if;

  if v_pack.status <> 'paid' then
    return false;
  end if;
  update public.document_packs set status = 'partially_refunded', refunded_at = now() where id = v_pack.id;
  return true;
end $function$;
revoke execute on function public.record_pack_refund(text, boolean, uuid) from public, anon, authenticated;
grant execute on function public.record_pack_refund(text, boolean, uuid) to service_role;

-- ── 4d) Havuzdan bir belge harca (PDF ekranı) ─────────────────────────────
-- Sözleşme zaten ödenmişse mevcut satırı döner (çift tıklama, tekrar deneme).
-- Sözleşme `ready` değilse harcanmaz (rota da bakar; doğrudan RPC çağrısı için
-- kapı burada da). Ref `pack:<pack>:<ödeme satırı id>`: her harcamada yeni —
-- elle kapatılmış (record_contract_refund) bir harcamadan sonra aynı paketten
-- yeniden harcama benzersiz ref kısıtına takılmaz.
-- Onay, checkout'taki gibi bu sözleşmeye ve bu kullanıcıya ait, tüketilmemiş
-- bir pdf_payment_consents satırı olmalı. En eski paketten harcanır (FIFO):
-- yeni alınan paket iade süresinde kullanılmamış kalır.
create or replace function public.spend_pack_document(
  p_contract_id uuid,
  p_consent_id uuid
)
returns table (payment_id uuid, remaining int)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_workspace_id uuid;
  v_status text;
  v_payment_id uuid;
  v_pack_id uuid;
  v_ref text;
begin
  select c.workspace_id, c.status::text into v_workspace_id, v_status from public.contracts c where c.id = p_contract_id;
  if v_uid is null or v_workspace_id is null
     or coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if v_status is distinct from 'ready' then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('document_packs:' || v_workspace_id::text, 0));

  select cp.id into v_payment_id from public.contract_payments cp
   where cp.contract_id = p_contract_id and cp.status = 'paid';
  if v_payment_id is null then
    select dp.id into v_pack_id from public.document_packs dp
     where dp.workspace_id = v_workspace_id and dp.status = 'paid' and dp.used < dp.documents
     order by dp.paid_at, dp.id
     limit 1
     for update;
    if v_pack_id is null then
      raise exception 'insufficient_documents' using errcode = 'P0001';
    end if;

    v_payment_id := gen_random_uuid();
    v_ref := 'pack:' || v_pack_id::text || ':' || v_payment_id::text;
    update public.pdf_payment_consents pc
       set paddle_transaction_id = v_ref
     where pc.id = p_consent_id
       and pc.contract_id = p_contract_id
       and pc.user_id = v_uid
       and pc.paddle_transaction_id is null;
    if not found then
      raise exception 'consent_mismatch' using errcode = '22023';
    end if;

    update public.document_packs set used = used + 1, last_used_at = now() where id = v_pack_id;
    insert into public.contract_payments (id, workspace_id, contract_id, paddle_transaction_id, pack_id)
    values (v_payment_id, v_workspace_id, p_contract_id, v_ref, v_pack_id);
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    values (v_workspace_id, v_uid, 'pdf_paid', p_contract_id);
  end if;

  return query
    select v_payment_id,
           coalesce((select sum(dp.documents - dp.used)::int from public.document_packs dp
                      where dp.workspace_id = v_workspace_id and dp.status = 'paid'), 0);
end $function$;
revoke execute on function public.spend_pack_document(uuid, uuid) from public, anon;
grant execute on function public.spend_pack_document(uuid, uuid) to authenticated;

-- ── 4e) Kalan belge (invoker: RLS üye olmayana satır göstermez → 0) ───────
create or replace function public.workspace_document_balance(p_workspace_id uuid)
returns int
language sql
stable
security invoker
set search_path to ''
as $function$
  select coalesce(sum(dp.documents - dp.used)::int, 0)
    from public.document_packs dp
   where dp.workspace_id = p_workspace_id and dp.status = 'paid';
$function$;
revoke execute on function public.workspace_document_balance(uuid) from public, anon;
grant execute on function public.workspace_document_balance(uuid) to authenticated;

-- ── 5) Aylık imha: paket kuralları ────────────────────────────────────────
-- 20261013120000'deki gövde aynen; yeni sayaçlar v_packs_unpaid / v_packs.
-- Sıra: ödemeler → paketler (pack_id RESTRICT) → onaylar.
create or replace function private.purge_expired_records(p_dry_run boolean default true)
returns table (tbl text, n bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_consents_unpaid bigint;
  v_payments        bigint;
  v_consents_paid   bigint;
  v_packs_unpaid    bigint;
  v_packs           bigint;
  v_runs            bigint;
  v_activity        bigint;
  v_llm             bigint;
  v_audit           bigint;
  v_creations       bigint;
begin
  if p_dry_run then
    select count(*) into v_consents_unpaid from public.pdf_payment_consents c
     where c.paddle_transaction_id is null and c.consented_at < now() - interval '30 days';
    select count(*) into v_payments from public.contract_payments p
     where not exists (select 1 from public.contracts k where k.id = p.contract_id)
       and greatest(p.paid_at, p.refunded_at, p.first_delivered_at, p.created_at) < now() - interval '3 years';
    -- Ödemesi bu koşuda silinecek olanlar da sayılır.
    select count(*) into v_consents_paid from public.pdf_payment_consents c
     where c.paddle_transaction_id is not null
       and not exists (select 1 from public.contracts k where k.id = c.contract_id)
       and not exists (
         select 1 from public.contract_payments p
          where p.paddle_transaction_id = c.paddle_transaction_id
            and greatest(p.paid_at, p.refunded_at, p.first_delivered_at, p.created_at) >= now() - interval '3 years');
    select count(*) into v_packs_unpaid from public.document_packs d
     where d.status = 'pending' and d.created_at < now() - interval '30 days';
    -- Bu koşuda silinecek ödeme satırları dışında bağlı satırı kalmayanlar.
    select count(*) into v_packs from public.document_packs d
     where d.status <> 'pending'
       and greatest(d.paid_at, d.refunded_at, d.last_used_at, d.created_at) < now() - interval '3 years'
       and (d.status <> 'paid' or d.used >= d.documents
            or exists (select 1 from public.workspaces w join auth.users u on u.id = w.owner_id
                        where w.id = d.workspace_id and u.deleted_at is not null))
       and not exists (
         select 1 from public.contract_payments p
          where p.pack_id = d.id
            and (exists (select 1 from public.contracts k where k.id = p.contract_id)
                 or greatest(p.paid_at, p.refunded_at, p.first_delivered_at, p.created_at) >= now() - interval '3 years'));
    select count(*) into v_runs from public.contract_operation_runs r
     where not exists (select 1 from public.contracts k where k.id = r.contract_id);
    select count(*) into v_activity from public.workspace_activity a
     where a.created_at < now() - interval '12 months';
    select count(*) into v_llm from public.llm_usage u
     where u.created_at < now() - interval '90 days';
    select count(*) into v_audit from public.admin_audit_log l
     where l.created_at < now() - interval '3 years';
    select count(*) into v_creations from private.contract_creations cc
     where cc.created_at < now() - interval '2 days';
  else
    -- Bayrak yalnızca bu transaction için; tg_append_only'nin tek istisnası.
    perform set_config('app.retention_purge', 'on', true);

    delete from public.pdf_payment_consents c
     where c.paddle_transaction_id is null and c.consented_at < now() - interval '30 days';
    get diagnostics v_consents_unpaid = row_count;

    delete from public.contract_payments p
     where not exists (select 1 from public.contracts k where k.id = p.contract_id)
       and greatest(p.paid_at, p.refunded_at, p.first_delivered_at, p.created_at) < now() - interval '3 years';
    get diagnostics v_payments = row_count;

    -- Tüketilmiş onay, ödeme satırı gidince gider (onay o ödemenin kanıtı).
    delete from public.pdf_payment_consents c
     where c.paddle_transaction_id is not null
       and not exists (select 1 from public.contracts k where k.id = c.contract_id)
       and not exists (select 1 from public.contract_payments p
                        where p.paddle_transaction_id = c.paddle_transaction_id);
    get diagnostics v_consents_paid = row_count;

    delete from public.document_packs d
     where d.status = 'pending' and d.created_at < now() - interval '30 days';
    get diagnostics v_packs_unpaid = row_count;

    -- Kalan belgesi olan açık hesabın paketi silinmez (belge hakkı süresiz).
    delete from public.document_packs d
     where d.status <> 'pending'
       and greatest(d.paid_at, d.refunded_at, d.last_used_at, d.created_at) < now() - interval '3 years'
       and (d.status <> 'paid' or d.used >= d.documents
            or exists (select 1 from public.workspaces w join auth.users u on u.id = w.owner_id
                        where w.id = d.workspace_id and u.deleted_at is not null))
       and not exists (select 1 from public.contract_payments p where p.pack_id = d.id);
    get diagnostics v_packs = row_count;

    delete from public.contract_operation_runs r
     where not exists (select 1 from public.contracts k where k.id = r.contract_id);
    get diagnostics v_runs = row_count;

    delete from public.workspace_activity a
     where a.created_at < now() - interval '12 months';
    get diagnostics v_activity = row_count;

    delete from public.llm_usage u
     where u.created_at < now() - interval '90 days';
    get diagnostics v_llm = row_count;

    delete from public.admin_audit_log l
     where l.created_at < now() - interval '3 years';
    get diagnostics v_audit = row_count;

    delete from private.contract_creations cc
     where cc.created_at < now() - interval '2 days';
    get diagnostics v_creations = row_count;

    perform set_config('app.retention_purge', 'off', true);

    -- Yönetmelik m. 7/3: her imha işlemi kaydedilir, kayıt ≥ 3 yıl saklanır.
    insert into public.admin_audit_log (actor_id, action, resource_type, resource_id, detail)
    values (null, 'retention_purge', 'retention', null, jsonb_build_object(
      'pdf_payment_consents_unpaid', v_consents_unpaid,
      'contract_payments',           v_payments,
      'pdf_payment_consents_paid',   v_consents_paid,
      'document_packs_unpaid',       v_packs_unpaid,
      'document_packs',              v_packs,
      'contract_operation_runs',     v_runs,
      'workspace_activity',          v_activity,
      'llm_usage',                   v_llm,
      'admin_audit_log',             v_audit,
      'contract_creations',          v_creations));
  end if;

  return query values
    ('pdf_payment_consents_unpaid', v_consents_unpaid),
    ('contract_payments',           v_payments),
    ('pdf_payment_consents_paid',   v_consents_paid),
    ('document_packs_unpaid',       v_packs_unpaid),
    ('document_packs',              v_packs),
    ('contract_operation_runs',     v_runs),
    ('workspace_activity',          v_activity),
    ('llm_usage',                   v_llm),
    ('admin_audit_log',             v_audit),
    ('contract_creations',          v_creations);
end $$;
revoke execute on function private.purge_expired_records(boolean) from public, anon, authenticated, service_role;

commit;
