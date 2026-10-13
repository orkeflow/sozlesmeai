-- Saklama süreleri ve hesap kapatma (2026-10-13, Txt.md Faz 1C).
--
-- Süreler SAHİBİN KARARIDIR (2026-10-13, lawyer önerisi
-- `Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md` (b)).
-- Gizlilik Politikası "Saklama süreleri" tablosu (legal.privacy.articles.retention.*)
-- bu sayıları yazar; birini değiştirmek metni de değiştirmek demektir
-- (docs/privacy-retention-ux.md §4).
--
--   contract_payments            sözleşme durdukça; silinince son ödeme olayından 3 yıl
--   pdf_payment_consents         ödemeye dönmemişse 30 gün; dönmüşse ödeme satırıyla birlikte
--   contract_operation_runs      sözleşme silinince ilk aylık koşuda
--   workspace_activity           12 ay
--   llm_usage                    90 gün
--   admin_audit_log              3 yıl (Silme Yönetmeliği m. 7/3: imha kayıtları ≥ 3 yıl)
--   private.contract_creations   2 gün (insert içinde + aylık koşu)
--
-- 1) APPEND-ONLY İSTİSNASI. tg_append_only tek bir durumda geçer: DELETE,
--    transaction-yerel `app.retention_purge = on` bayrağı ve current_user =
--    postgres. Bayrağı yalnızca purge_expired_records (SECURITY DEFINER, owner
--    postgres) kurar. service_role/authenticated bayrağı kursa bile current_user
--    postgres olmadığı için reddedilir. UPDATE ve TRUNCATE hiçbir durumda geçmez.
--    Tetikleyiciler KAPATILMAZ.
--
-- 2) private.purge_expired_records(p_dry_run) — aylık periyodik imha (Yönetmelik
--    m. 11: operatör VERBİS'ten muaf → 11/3 üç ay; aylık koşu her iki dalı da
--    karşılar). Dry-run varsayılan: yalnızca sayar. Gerçek koşu, tablo başına
--    sayılarla bir admin_audit_log satırı yazar (m. 7/3).
--
-- 3) public.record_account_closure(user, detail) — scripts/close-account.mjs
--    soft delete'ten SONRA çağırır. Supabase soft delete e-postayı
--    sha256(uuid + e-posta) yapar; uuid'yi bilen biri adayı deneyebilir, yani
--    takma ad. Bu fonksiyon auth ve profil e-postasını adresten türemeyen
--    `closed-<uuid>@deleted.invalid` ile ezer (lawyer R4), profili adlandırır ve
--    kapatma kaydını (onay zaman damgaları dahil, ad/e-posta HARİÇ) yazar (R1, R2).
--    Yalnızca service_role.
--
-- 4) Günlük sözleşme sınırının sayaç satırları insert anında 2 günden eskiyse
--    silinir (claim_email_send kalıbı) — aylık koşu yalnızca yedek.
--
-- 5) pg_cron: her ayın 1'i 03:00 UTC. İlk koşudan sonra cron.job_run_details
--    okunur.

-- ── 1) Append-only istisnası ─────────────────────────────────────────────
create or replace function private.tg_append_only()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE'
     and current_setting('app.retention_purge', true) = 'on'
     and current_user = 'postgres' then
    return null;
  end if;
  raise exception 'append_only'
    using errcode = '42501',
          detail  = format('%s.%s: %s engellendi (append-only tablo)',
                           tg_table_schema, tg_table_name, tg_op);
end $$;
revoke execute on function private.tg_append_only() from public, anon, authenticated;

-- ── 2) Aylık periyodik imha ─────────────────────────────────────────────
create or replace function private.purge_expired_records(p_dry_run boolean default true)
returns table (tbl text, n bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_consents_unpaid bigint;
  v_payments        bigint;
  v_consents_paid   bigint;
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
    ('contract_operation_runs',     v_runs),
    ('workspace_activity',          v_activity),
    ('llm_usage',                   v_llm),
    ('admin_audit_log',             v_audit),
    ('contract_creations',          v_creations);
end $$;
revoke execute on function private.purge_expired_records(boolean) from public, anon, authenticated, service_role;

-- ── 3) Hesap kapatma kaydı ──────────────────────────────────────────────
create or replace function public.record_account_closure(p_user uuid, p_detail jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_deleted_at timestamptz;
  v_email text := 'closed-' || p_user::text || '@deleted.invalid';
begin
  select u.deleted_at into v_deleted_at from auth.users u where u.id = p_user;
  if not found then
    raise exception 'not_found';
  end if;
  -- Önce GoTrue soft delete (oturumlar, parola, kimlikler); bu yalnızca bitirir.
  if v_deleted_at is null then
    raise exception 'invalid_input';
  end if;

  -- on_auth_user_email_changed → tg_sync_profile_email profile aynı değeri yazar.
  update auth.users set email = v_email
   where id = p_user and email is distinct from v_email;
  update public.profiles set full_name = 'Kapatılmış hesap', email = v_email
   where id = p_user;

  -- Kullanıcı başına tek kayıt: yarıda kalan koşunun tekrarı ikinci satır yazmaz.
  if not exists (select 1 from public.admin_audit_log l
                  where l.action = 'account_closure' and l.resource_id = p_user::text) then
    insert into public.admin_audit_log (actor_id, action, resource_type, resource_id, detail)
    values (null, 'account_closure', 'user', p_user::text,
            coalesce(p_detail, '{}'::jsonb) || jsonb_build_object('completed_at', now()));
  end if;
end $$;
revoke execute on function public.record_account_closure(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.record_account_closure(uuid, jsonb) to service_role;

-- ── 4) Günlük sınır sayacı: 2 günden eskiler insert anında gider ──────────
create or replace function private.tg_contracts_daily_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  -- Sınırın TEK yeri. Değiştirmek bir migration (create or replace), deploy değil.
  c_daily_limit constant int := 5;
  v_uid uuid := (select auth.uid());
  v_count int;
begin
  if v_uid is null or private.is_platform_admin() then
    return new;
  end if;

  -- Aynı kullanıcının paralel iki insert'i sayımı birlikte okuyup ikisi de geçmesin.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  -- Saklama süresi 2 gün (Gizlilik Politikası r5). Pencere 24 saat; ikinci gün pay.
  delete from private.contract_creations where created_at < now() - interval '2 days';

  select count(*) into v_count
  from private.contract_creations c
  where c.user_id = v_uid
    and c.created_at > now() - interval '24 hours';

  if v_count >= c_daily_limit then
    raise exception 'daily_contract_limit';
  end if;

  insert into private.contract_creations (user_id) values (v_uid);
  return new;
end $$;
revoke execute on function private.tg_contracts_daily_limit() from public, anon, authenticated;

-- ── 5) Zamanlama ────────────────────────────────────────────────────────
create extension if not exists pg_cron with schema pg_catalog;
-- Aynı adla yeniden çağrı işi günceller (pg_cron ≥ 1.4).
select cron.schedule('retention-purge', '0 3 1 * *',
                     $$select private.purge_expired_records(false)$$);
