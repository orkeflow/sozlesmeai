-- Sözleşme hakkı (adetli) + Aylık Sınırsız abonelik (2026-10-14, Txt.md —
-- sahibin kararları; plan ~/.claude/plans/verdi-im-promptu-bu-uygulamaya-transient-creek.md).
-- Geri alınan belge paketleri migration'ının (etiket backup/document-packs,
-- 20261014120000 — hiç uygulanmadı) uyarlamasıdır.
--
-- Model: bir sözleşmenin İLK PDF'i yine bir `contract_payments` satırı ister;
-- PDF kapısı, teslim kaydı ve ödeme satırlarının saklama kuralı DEĞİŞMEZ.
-- Satırı yazan üç yol:
--   (a) SÖZLEŞME HAKKI: çalışma alanı istediği adette (1..100) hak satın alır;
--       sözleşmenin ilk PDF'inde havuzdan 1 hak düşer (contract_payments.right_purchase_id).
--       Satın alma bir sözleşme ekranından başladıysa, ödeme anında o sözleşmeye
--       aynı transaction'da 1 hak harcanır (ikinci tık yok).
--   (b) AYLIK SINIRSIZ: etkin abonelik varken ilk PDF hak düşmeden açılır
--       (contract_payments.subscription_id); abonelik bitince açılmış
--       sözleşmeler açık kalır.
--   (c) Eski tek sözleşme siparişleri (record_contract_payment) — geçişten önce
--       açılmış checkout'lar ve iadeleri için korunur.
--
-- Sahibin kararları: birim "sözleşme hakkı" ("kredi"/"kontör" yok); hak
-- SÜRESİZ; satın almadan 14 gün içinde orantılı iade (operatör Lemon
-- Squeezy'de kısmi iade yapar → kullanılmamış haklar kapanır). Birim fiyat bu
-- dosyada YOK: alım anında Lemon Squeezy sipariş kaleminden (unit_price_kurus)
-- yazılır — iade formülü bu değeri kullanır. docs/billing.md.
--
-- Saklama (Gizlilik Politikası `retention` tablosu bu satırları yazar; biri
-- değişirse metin de değişir — docs/privacy-retention-ux.md §4):
--
--   contract_right_purchases (ödenmemiş niyet)  30 gün (pdf_payment_consents ile aynı)
--   contract_right_purchases (ödenmiş)          kendisinden harcanmış ödeme satırı kalmamışsa
--                                               ve kalan hakkı yoksa / iade edilmişse / hesap
--                                               kapatılmışsa: son olaydan 3 yıl
--                                               (kalan hakkı olan açık hesabın alımı silinmez)
--   workspace_subscriptions (ödenmemiş niyet)   30 gün
--   workspace_subscriptions (sona ermiş)        kendisiyle açılmış ödeme satırı kalmamışsa:
--                                               son olaydan 3 yıl
--
-- 1) public.contract_right_purchases. `pending` satır checkout'tan ÖNCE yazılan
--    NİYET satırıdır: webhook custom_data'ya değil bu satıra bağlanır; kullanıcı
--    ya da adet tutmazsa 'purchase_mismatch'. Alıcının checkout[custom] ile
--    oynaması hak açmaz (20261009120000 kalıbı). Niyet satırı aynı zamanda SATIN
--    ALMA ÖNCESİ BİLGİLENDİRME ONAYININ kaydıdır (consented_at +
--    consent_policy_version): onay kutusu işaretlenmeden checkout rotası satır
--    yazmaz.
--
-- 2) public.workspace_subscriptions. Aynı niyet kalıbı; durum Lemon Squeezy
--    aboneliğinin aynasıdır ve yalnızca webhook (record_subscription_state)
--    yazar. Olaylar sırasız gelebilir: ls_updated_at'ten eski olay yok sayılır.
--    Etkin = active | on_trial | past_due (LS 2 haftalık yeniden deneme penceresi)
--    | cancelled ve ends_at gelmemiş — ve abone "hemen sona ersin" dememiş
--    (ended_early_at; request_subscription_end_now, kalan gün iadesi operatörde).
--
-- 3) contract_payments.right_purchase_id / subscription_id + "sözleşme başına
--    tek paid satır" kısmi unique index'i. UYGULAMADAN ÖNCE canlıda şunun 0 satır
--    döndüğü doğrulanır:
--      select contract_id from public.contract_payments
--       where status = 'paid' group by contract_id having count(*) > 1;
--
-- 4) record_contract_payment: sözleşmenin BAŞKA bir yoldan zaten 'paid' satırı
--    varsa 'already_paid' (webhook 200 + hata günlüğü; mükerrer ödeme, operatör
--    iade eder). Bu olmadan yeni index 23505 verir ve webhook sonsuza dek 500 döner.
--
-- 5) private.purge_expired_records dört kural kazanır (yukarıdaki süreler).
--
-- Bu dosya yazıldı, UYGULANMADI. Uygulama: docs/supabase-ops.md (execute_sql +
-- elle schema_migrations satırı), ardından supabase/checks/security_assertions.sql.
-- Webhook, PDF rotası ve spend-right rotası aynı dağıtımda bu migration'a bağlı.

begin;

-- ── 1) Hak alımları ───────────────────────────────────────────────────────
create table public.contract_right_purchases (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces(id) on delete restrict,
  user_id          uuid not null,
  -- Niyette seçilen adet; webhook siparişteki adedin bununla aynı olmasını ister.
  quantity         int not null check (quantity between 1 and 100),
  used             int not null default 0,
  -- Alım anında Lemon Squeezy'nin bir hak için aldığı tutar (kuruş). Orantılı
  -- iade formülünün birim fiyatı; niyette null.
  unit_price_kurus int check (unit_price_kurus is null or unit_price_kurus > 0),
  order_ref        text unique,
  status           text not null default 'pending'
                   check (status in ('pending', 'paid', 'partially_refunded', 'refunded')),
  -- Alım bir sözleşme ekranından başladıysa: ödeme anında o sözleşmeye bir hak
  -- harcanır; onay o sözleşmenin pdf_payment_consents satırıdır.
  contract_id      uuid,
  pdf_consent_id   uuid,
  consented_at           timestamptz not null default now(),
  consent_policy_version text not null check (length(consent_policy_version) > 0),
  created_at   timestamptz not null default now(),
  paid_at      timestamptz,
  refunded_at  timestamptz,
  last_used_at timestamptz,
  constraint contract_right_purchases_used_check check (used >= 0 and used <= quantity),
  constraint contract_right_purchases_contract_check
    check ((contract_id is null) = (pdf_consent_id is null))
);
create index contract_right_purchases_workspace_idx on public.contract_right_purchases (workspace_id, status);

alter table public.contract_right_purchases enable row level security;
create policy contract_right_purchases_select on public.contract_right_purchases
  for select to authenticated
  using (workspace_id in (select private.workspace_ids_for_current_user()) or private.is_platform_admin());
revoke all on public.contract_right_purchases from public, anon, authenticated;
grant select on public.contract_right_purchases to authenticated;

-- ── 2) Abonelikler ────────────────────────────────────────────────────────
create table public.workspace_subscriptions (
  id                 uuid primary key default gen_random_uuid(),
  workspace_id       uuid not null references public.workspaces(id) on delete restrict,
  user_id            uuid not null,
  -- 'ls:sub:<Lemon Squeezy abonelik id>'; niyette null.
  subscription_ref   text unique,
  status             text not null default 'pending'
                     check (status in ('pending', 'on_trial', 'active', 'paused', 'past_due',
                                       'unpaid', 'cancelled', 'expired')),
  renews_at          timestamptz,
  ends_at            timestamptz,
  -- Lemon Squeezy'nin abonelik nesnesindeki updated_at: sırasız gelen eski olay yok sayılır.
  ls_updated_at      timestamptz,
  -- Abone "hemen sona ersin" dedi (6502 m. 52/5; Abonelik Yön. 24/1, 25/3):
  -- abonelik bu andan itibaren etkin sayılmaz; Lemon Squeezy'de yenileme
  -- iptal edilir ve kalan günlerin ücretini operatör 15 gün içinde iade eder.
  -- Yalnızca request_subscription_end_now yazar; webhook dokunmaz.
  ended_early_at     timestamptz,
  consented_at           timestamptz not null default now(),
  consent_policy_version text not null check (length(consent_policy_version) > 0),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index workspace_subscriptions_workspace_idx on public.workspace_subscriptions (workspace_id, status);

alter table public.workspace_subscriptions enable row level security;
create policy workspace_subscriptions_select on public.workspace_subscriptions
  for select to authenticated
  using (workspace_id in (select private.workspace_ids_for_current_user()) or private.is_platform_admin());
revoke all on public.workspace_subscriptions from public, anon, authenticated;
grant select on public.workspace_subscriptions to authenticated;

-- Etkin abonelik (PDF kapısı, niyet ve kilit açma burada sorar).
create or replace function private.workspace_subscription_id(p_workspace_id uuid)
returns uuid
language sql
stable
security definer
set search_path to ''
as $function$
  select s.id from public.workspace_subscriptions s
   where s.workspace_id = p_workspace_id
     and s.ended_early_at is null
     and (s.status in ('active', 'on_trial', 'past_due')
          or (s.status = 'cancelled' and s.ends_at > now()))
   order by s.created_at desc
   limit 1;
$function$;
revoke execute on function private.workspace_subscription_id(uuid) from public, anon, authenticated;

-- ── 3) Ödeme satırı kaynağını taşır; sözleşme başına tek paid satır ──────
alter table public.contract_payments
  add column right_purchase_id uuid references public.contract_right_purchases(id) on delete restrict,
  add column subscription_id   uuid references public.workspace_subscriptions(id) on delete restrict;
create index contract_payments_right_purchase_idx on public.contract_payments (right_purchase_id)
  where right_purchase_id is not null;
create index contract_payments_subscription_idx on public.contract_payments (subscription_id)
  where subscription_id is not null;
create unique index contract_payments_one_paid_idx on public.contract_payments (contract_id) where status = 'paid';

-- ── 4) Eski tek sözleşme ödemesi: sözleşme zaten ödenmişse açıkça reddet ──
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

  update public.pdf_payment_consents pc
     set paddle_transaction_id = p_transaction_id
   where pc.id = p_consent_id
     and pc.contract_id = p_contract_id
     and pc.user_id = p_user_id
     and (pc.paddle_transaction_id is null or pc.paddle_transaction_id = p_transaction_id);
  if not found then
    raise exception 'consent_mismatch' using errcode = '22023';
  end if;

  -- Hak harcaması ve abonelikle açma ile aynı kilit: "tek paid satır"
  -- index'inde 23505'e düşülmesin.
  perform pg_advisory_xact_lock(hashtextextended('contract_rights:' || v_workspace_id::text, 0));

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

-- ── 5a) Hak alım niyeti (checkout'tan önce) ───────────────────────────────
-- p_contract_id + p_pdf_consent_id birlikte: alım bir sözleşme ekranından
-- başladı; onay satırı bu kullanıcıya ve bu sözleşmeye ait, tüketilmemiş olmalı.
create or replace function public.create_rights_intent(
  p_workspace_id uuid,
  p_quantity int,
  p_policy_version text,
  p_contract_id uuid default null,
  p_pdf_consent_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null
     or coalesce(private.current_workspace_role(p_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 100
     or p_policy_version is null or length(p_policy_version) = 0 or length(p_policy_version) > 32
     or ((p_contract_id is null) <> (p_pdf_consent_id is null)) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if p_contract_id is not null and not exists (
       select 1 from public.pdf_payment_consents pc
         join public.contracts c on c.id = pc.contract_id
        where pc.id = p_pdf_consent_id
          and pc.contract_id = p_contract_id
          and pc.user_id = v_uid
          and pc.paddle_transaction_id is null
          and c.workspace_id = p_workspace_id) then
    raise exception 'consent_mismatch' using errcode = '22023';
  end if;

  insert into public.contract_right_purchases
    (workspace_id, user_id, quantity, consent_policy_version, contract_id, pdf_consent_id)
  values (p_workspace_id, v_uid, p_quantity, p_policy_version, p_contract_id, p_pdf_consent_id)
  returning id into v_id;
  return v_id;
end $function$;
revoke execute on function public.create_rights_intent(uuid, int, text, uuid, uuid) from public, anon;
grant execute on function public.create_rights_intent(uuid, int, text, uuid, uuid) to authenticated;

-- ── 5b) Hak alımının ödenmesi (webhook) ───────────────────────────────────
-- newly_paid: alım bu çağrıda ödendi (false: tekrar teslim ya da iade izi).
-- spent_contract_id: niyet bir sözleşme taşıyorsa ve ona bu çağrıda hak
-- harcandıysa o sözleşme (webhook "PDF hazır" e-postasını buna göre atar).
-- Harcama yapılamazsa (sözleşme bu arada başka yoldan açıldı, onay tüketildi,
-- sözleşme yok) alım YİNE ödenir; haklar havuzda kalır.
create or replace function public.record_rights_purchase(
  p_order_ref text,
  p_purchase_id uuid,
  p_user_id uuid,
  p_quantity int,
  p_unit_price_kurus int
)
returns table (newly_paid boolean, spent_contract_id uuid)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_p public.contract_right_purchases%rowtype;
  v_payment_id uuid;
  v_ref text;
  v_contract_ws uuid;
begin
  if p_order_ref is null or length(p_order_ref) = 0 or p_purchase_id is null or p_user_id is null
     or p_quantity is null or p_quantity <= 0 or p_unit_price_kurus is null or p_unit_price_kurus <= 0 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select * into v_p from public.contract_right_purchases rp where rp.id = p_purchase_id for update;
  if not found
     or v_p.user_id <> p_user_id
     or v_p.quantity <> p_quantity
     or (v_p.order_ref is not null and v_p.order_ref <> p_order_ref)
     or exists (select 1 from public.contract_right_purchases o
                 where o.order_ref = p_order_ref and o.id <> p_purchase_id) then
    raise exception 'purchase_mismatch' using errcode = '22023';
  end if;

  if v_p.status <> 'pending' then
    return query select false, null::uuid;
    return;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('contract_rights:' || v_p.workspace_id::text, 0));

  update public.contract_right_purchases
     set status = 'paid', order_ref = p_order_ref, unit_price_kurus = p_unit_price_kurus, paid_at = now()
   where id = p_purchase_id;

  if v_p.contract_id is not null then
    select c.workspace_id into v_contract_ws from public.contracts c where c.id = v_p.contract_id;
    if v_contract_ws = v_p.workspace_id
       and not exists (select 1 from public.contract_payments cp
                        where cp.contract_id = v_p.contract_id and cp.status = 'paid') then
      v_payment_id := gen_random_uuid();
      v_ref := 'right:' || p_purchase_id::text || ':' || v_payment_id::text;
      update public.pdf_payment_consents pc
         set paddle_transaction_id = v_ref
       where pc.id = v_p.pdf_consent_id
         and pc.contract_id = v_p.contract_id
         and pc.user_id = p_user_id
         and pc.paddle_transaction_id is null;
      if found then
        update public.contract_right_purchases set used = used + 1, last_used_at = now() where id = p_purchase_id;
        insert into public.contract_payments (id, workspace_id, contract_id, paddle_transaction_id, right_purchase_id)
        values (v_payment_id, v_p.workspace_id, v_p.contract_id, v_ref, p_purchase_id);
        insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
        values (v_p.workspace_id, null, 'pdf_paid', v_p.contract_id);
        return query select true, v_p.contract_id;
        return;
      end if;
    end if;
  end if;

  return query select true, null::uuid;
end $function$;
revoke execute on function public.record_rights_purchase(text, uuid, uuid, int, int) from public, anon, authenticated;
grant execute on function public.record_rights_purchase(text, uuid, uuid, int, int) to service_role;

-- ── 5c) Hak alımının iadesi (webhook) ─────────────────────────────────────
-- Tam iade: alım ve ondan açılmış PDF hakları kapanır. Kısmi iade (orantılı
-- iadenin normal yolu): kullanılmamış haklar kapanır, harcananlar kalır.
-- Sipariş henüz yazılmamışsa: TAM iadede niyet satırı 'refunded' iz olur ve
-- sonradan gelen order_created hak açmaz; KISMİ iadede 'order_not_found'
-- (webhook 500 → Lemon Squeezy tekrar dener, order_created önce yazılır).
create or replace function public.record_rights_refund(
  p_order_ref text,
  p_full boolean,
  p_purchase_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_p public.contract_right_purchases%rowtype;
begin
  if p_order_ref is null or length(p_order_ref) = 0 or p_full is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select * into v_p from public.contract_right_purchases rp where rp.order_ref = p_order_ref for update;
  if not found then
    if not p_full then
      raise exception 'order_not_found' using errcode = 'P0002';
    end if;
    if p_purchase_id is not null then
      update public.contract_right_purchases
         set status = 'refunded', refunded_at = now(), order_ref = p_order_ref
       where id = p_purchase_id and status = 'pending' and order_ref is null;
    end if;
    return false;
  end if;

  if p_full then
    if v_p.status = 'refunded' then
      return false;
    end if;
    update public.contract_right_purchases set status = 'refunded', refunded_at = now() where id = v_p.id;
    with revoked as (
      update public.contract_payments cp
         set status = 'refunded', refunded_at = now()
       where cp.right_purchase_id = v_p.id and cp.status = 'paid'
      returning cp.workspace_id, cp.contract_id
    )
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    select r.workspace_id, null, 'pdf_refunded', r.contract_id from revoked r;
    return true;
  end if;

  if v_p.status <> 'paid' then
    return false;
  end if;
  update public.contract_right_purchases set status = 'partially_refunded', refunded_at = now() where id = v_p.id;
  return true;
end $function$;
revoke execute on function public.record_rights_refund(text, boolean, uuid) from public, anon, authenticated;
grant execute on function public.record_rights_refund(text, boolean, uuid) to service_role;

-- ── 5d) Havuzdan bir hak harca (PDF ekranı) ───────────────────────────────
-- Sözleşme zaten ödenmişse mevcut satırı döner (çift tıklama, tekrar deneme).
-- Ref `right:<alım>:<ödeme satırı id>`: her harcamada yeni. Onay, bu sözleşmeye
-- ve bu kullanıcıya ait tüketilmemiş bir pdf_payment_consents satırı olmalı.
-- En eski alımdan harcanır (FIFO): yeni alım iade süresinde kullanılmamış kalır.
create or replace function public.spend_contract_right(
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
  v_purchase_id uuid;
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

  perform pg_advisory_xact_lock(hashtextextended('contract_rights:' || v_workspace_id::text, 0));

  select cp.id into v_payment_id from public.contract_payments cp
   where cp.contract_id = p_contract_id and cp.status = 'paid';
  if v_payment_id is null then
    select rp.id into v_purchase_id from public.contract_right_purchases rp
     where rp.workspace_id = v_workspace_id and rp.status = 'paid' and rp.used < rp.quantity
     order by rp.paid_at, rp.id
     limit 1
     for update;
    if v_purchase_id is null then
      raise exception 'insufficient_rights' using errcode = 'P0001';
    end if;

    v_payment_id := gen_random_uuid();
    v_ref := 'right:' || v_purchase_id::text || ':' || v_payment_id::text;
    update public.pdf_payment_consents pc
       set paddle_transaction_id = v_ref
     where pc.id = p_consent_id
       and pc.contract_id = p_contract_id
       and pc.user_id = v_uid
       and pc.paddle_transaction_id is null;
    if not found then
      raise exception 'consent_mismatch' using errcode = '22023';
    end if;

    update public.contract_right_purchases set used = used + 1, last_used_at = now() where id = v_purchase_id;
    insert into public.contract_payments (id, workspace_id, contract_id, paddle_transaction_id, right_purchase_id)
    values (v_payment_id, v_workspace_id, p_contract_id, v_ref, v_purchase_id);
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    values (v_workspace_id, v_uid, 'pdf_paid', p_contract_id);
  end if;

  return query
    select v_payment_id,
           coalesce((select sum(rp.quantity - rp.used)::int from public.contract_right_purchases rp
                      where rp.workspace_id = v_workspace_id and rp.status = 'paid'), 0);
end $function$;
revoke execute on function public.spend_contract_right(uuid, uuid) from public, anon;
grant execute on function public.spend_contract_right(uuid, uuid) to authenticated;

-- ── 6a) Abonelik niyeti (checkout'tan önce) ───────────────────────────────
create or replace function public.create_subscription_intent(
  p_workspace_id uuid,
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
  if p_policy_version is null or length(p_policy_version) = 0 or length(p_policy_version) > 32 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if private.workspace_subscription_id(p_workspace_id) is not null then
    raise exception 'already_subscribed' using errcode = '22023';
  end if;

  insert into public.workspace_subscriptions (workspace_id, user_id, consent_policy_version)
  values (p_workspace_id, (select auth.uid()), p_policy_version)
  returning id into v_id;
  return v_id;
end $function$;
revoke execute on function public.create_subscription_intent(uuid, text) from public, anon;
grant execute on function public.create_subscription_intent(uuid, text) to authenticated;

-- ── 6b) Abonelik durumu (webhook, subscription_* olayları) ────────────────
-- Ref bilinmiyorsa niyet satırına bağlanır (kullanıcı tutmalı, niyet boşta
-- olmalı). İkisi de yoksa 'subscription_not_found' (webhook 500 → LS tekrar
-- dener). Eski olay (ls_updated_at geride) changed=false döner, hiçbir şey
-- yazmaz. Webhook e-postaları buna göre seçer: previous_status 'pending' →
-- başladı e-postası; 'cancelled'a geçiş → sona erdirme e-postası
-- (ended_early → "hemen" sürümü).
create or replace function public.record_subscription_state(
  p_subscription_ref text,
  p_intent_id uuid,
  p_user_id uuid,
  p_status text,
  p_renews_at timestamptz,
  p_ends_at timestamptz,
  p_ls_updated_at timestamptz
)
returns table (changed boolean, previous_status text, ended_early boolean, subscriber_id uuid)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_s public.workspace_subscriptions%rowtype;
begin
  if p_subscription_ref is null or length(p_subscription_ref) = 0 or p_ls_updated_at is null
     or p_status is null or p_status not in ('on_trial', 'active', 'paused', 'past_due',
                                             'unpaid', 'cancelled', 'expired') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select * into v_s from public.workspace_subscriptions s where s.subscription_ref = p_subscription_ref for update;
  if not found then
    if p_intent_id is null or p_user_id is null then
      raise exception 'subscription_not_found' using errcode = 'P0002';
    end if;
    select * into v_s from public.workspace_subscriptions s where s.id = p_intent_id for update;
    if not found then
      raise exception 'subscription_not_found' using errcode = 'P0002';
    end if;
    if v_s.user_id <> p_user_id or v_s.subscription_ref is not null or v_s.status <> 'pending' then
      raise exception 'purchase_mismatch' using errcode = '22023';
    end if;
  elsif v_s.ls_updated_at is not null and p_ls_updated_at < v_s.ls_updated_at then
    return query select false, v_s.status, v_s.ended_early_at is not null, v_s.user_id;
    return;
  end if;

  update public.workspace_subscriptions
     set subscription_ref = p_subscription_ref,
         status = p_status,
         renews_at = p_renews_at,
         ends_at = p_ends_at,
         ls_updated_at = p_ls_updated_at,
         updated_at = now()
   where id = v_s.id;

  if v_s.status is distinct from p_status then
    insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
    values (v_s.workspace_id, null, 'plan_changed', v_s.id);
  end if;
  return query select true, v_s.status, v_s.ended_early_at is not null, v_s.user_id;
end $function$;
revoke execute on function public.record_subscription_state(text, uuid, uuid, text, timestamptz, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.record_subscription_state(text, uuid, uuid, text, timestamptz, timestamptz, timestamptz)
  to service_role;

-- ── 6b') Aboneliği hemen sona erdir (iptal penceresi, "hemen" seçeneği) ──
-- Abonelik bu anda etkinliğini yitirir (ended_early_at); rota ardından Lemon
-- Squeezy'de yenilemeyi iptal eder, webhook iptal olayında sona erdirme
-- e-postasını ("hemen" sürümü, operatöre gizli kopya) atar ve operatör kalan
-- günlerin ücretini 15 gün içinde iade eder. Döner: Lemon Squeezy ref'i
-- (rota iptali onunla yapar). Etkin abonelik yoksa 'subscription_inactive'.
create or replace function public.request_subscription_end_now(p_workspace_id uuid)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
  v_ref text;
begin
  if (select auth.uid()) is null
     or coalesce(private.current_workspace_role(p_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  v_id := private.workspace_subscription_id(p_workspace_id);
  if v_id is null then
    raise exception 'subscription_inactive' using errcode = 'P0001';
  end if;

  update public.workspace_subscriptions
     set ended_early_at = now(), updated_at = now()
   where id = v_id
  returning subscription_ref into v_ref;

  insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
  values (p_workspace_id, (select auth.uid()), 'plan_changed', v_id);
  return v_ref;
end $function$;
revoke execute on function public.request_subscription_end_now(uuid) from public, anon;
grant execute on function public.request_subscription_end_now(uuid) to authenticated;

-- ── 6c) Abonelikle sözleşme açma (PDF rotası) ─────────────────────────────
-- Etkin abonelik varken sözleşmenin ilk PDF'i hak düşmeden açılır. Onay
-- abonelik checkout'unda alındı (anında ifa). Sözleşme zaten ödenmişse mevcut
-- satırı döner. Abonelik bitince açılmış sözleşmeler açık kalır.
create or replace function public.unlock_contract_with_subscription(p_contract_id uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_workspace_id uuid;
  v_status text;
  v_sub_id uuid;
  v_payment_id uuid;
begin
  select c.workspace_id, c.status::text into v_workspace_id, v_status from public.contracts c where c.id = p_contract_id;
  if v_uid is null or v_workspace_id is null
     or coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if v_status is distinct from 'ready' then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('contract_rights:' || v_workspace_id::text, 0));

  select cp.id into v_payment_id from public.contract_payments cp
   where cp.contract_id = p_contract_id and cp.status = 'paid';
  if v_payment_id is not null then
    return v_payment_id;
  end if;

  v_sub_id := private.workspace_subscription_id(v_workspace_id);
  if v_sub_id is null then
    raise exception 'subscription_inactive' using errcode = 'P0001';
  end if;

  v_payment_id := gen_random_uuid();
  insert into public.contract_payments (id, workspace_id, contract_id, paddle_transaction_id, subscription_id)
  values (v_payment_id, v_workspace_id, p_contract_id,
          'sub:' || v_sub_id::text || ':' || v_payment_id::text, v_sub_id);
  insert into public.workspace_activity (workspace_id, actor_id, kind, subject_id)
  values (v_workspace_id, v_uid, 'pdf_paid', p_contract_id);
  return v_payment_id;
end $function$;
revoke execute on function public.unlock_contract_with_subscription(uuid) from public, anon;
grant execute on function public.unlock_contract_with_subscription(uuid) to authenticated;

-- ── 7) Ödeme durumu (invoker: RLS üye olmayana satır göstermez → 0/false) ─
create or replace function public.workspace_billing_state(p_workspace_id uuid)
returns table (
  balance int,
  subscription_active boolean,
  subscription_status text,
  renews_at timestamptz,
  ends_at timestamptz
)
language sql
stable
security invoker
set search_path to ''
as $function$
  with sub as (
    select case when s.ended_early_at is not null then 'ended_early' else s.status end as status,
           s.renews_at, coalesce(s.ended_early_at, s.ends_at) as ends_at,
           (s.ended_early_at is null
            and (s.status in ('active', 'on_trial', 'past_due')
                 or (s.status = 'cancelled' and s.ends_at > now()))) as active
      from public.workspace_subscriptions s
     where s.workspace_id = p_workspace_id and s.status <> 'pending'
     order by s.created_at desc
     limit 1
  )
  select coalesce((select sum(rp.quantity - rp.used)::int from public.contract_right_purchases rp
                    where rp.workspace_id = p_workspace_id and rp.status = 'paid'), 0),
         coalesce((select sub.active from sub), false),
         (select sub.status from sub),
         (select sub.renews_at from sub),
         (select sub.ends_at from sub);
$function$;
revoke execute on function public.workspace_billing_state(uuid) from public, anon;
grant execute on function public.workspace_billing_state(uuid) to authenticated;

-- ── 8) Aylık imha: hak ve abonelik kuralları ──────────────────────────────
-- 20261013120000'deki gövde aynen; yeni sayaçlar v_rights_unpaid / v_rights /
-- v_subs_unpaid / v_subs. Sıra: ödemeler → alımlar/abonelikler (RESTRICT) → onaylar.
create or replace function private.purge_expired_records(p_dry_run boolean default true)
returns table (tbl text, n bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_consents_unpaid bigint;
  v_payments        bigint;
  v_consents_paid   bigint;
  v_rights_unpaid   bigint;
  v_rights          bigint;
  v_subs_unpaid     bigint;
  v_subs            bigint;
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
    select count(*) into v_rights_unpaid from public.contract_right_purchases d
     where d.status = 'pending' and d.created_at < now() - interval '30 days';
    -- Bu koşuda silinecek ödeme satırları dışında bağlı satırı kalmayanlar.
    select count(*) into v_rights from public.contract_right_purchases d
     where d.status <> 'pending'
       and greatest(d.paid_at, d.refunded_at, d.last_used_at, d.created_at) < now() - interval '3 years'
       and (d.status <> 'paid' or d.used >= d.quantity
            or exists (select 1 from public.workspaces w join auth.users u on u.id = w.owner_id
                        where w.id = d.workspace_id and u.deleted_at is not null))
       and not exists (
         select 1 from public.contract_payments p
          where p.right_purchase_id = d.id
            and (exists (select 1 from public.contracts k where k.id = p.contract_id)
                 or greatest(p.paid_at, p.refunded_at, p.first_delivered_at, p.created_at) >= now() - interval '3 years'));
    select count(*) into v_subs_unpaid from public.workspace_subscriptions s
     where s.status = 'pending' and s.created_at < now() - interval '30 days';
    select count(*) into v_subs from public.workspace_subscriptions s
     where (s.status in ('expired', 'unpaid') or (s.status = 'cancelled' and s.ends_at < now())
            or s.ended_early_at is not null)
       and greatest(s.ends_at, s.updated_at, s.created_at) < now() - interval '3 years'
       and not exists (
         select 1 from public.contract_payments p
          where p.subscription_id = s.id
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

    delete from public.contract_right_purchases d
     where d.status = 'pending' and d.created_at < now() - interval '30 days';
    get diagnostics v_rights_unpaid = row_count;

    -- Kalan hakkı olan açık hesabın alımı silinmez (hak süresiz).
    delete from public.contract_right_purchases d
     where d.status <> 'pending'
       and greatest(d.paid_at, d.refunded_at, d.last_used_at, d.created_at) < now() - interval '3 years'
       and (d.status <> 'paid' or d.used >= d.quantity
            or exists (select 1 from public.workspaces w join auth.users u on u.id = w.owner_id
                        where w.id = d.workspace_id and u.deleted_at is not null))
       and not exists (select 1 from public.contract_payments p where p.right_purchase_id = d.id);
    get diagnostics v_rights = row_count;

    delete from public.workspace_subscriptions s
     where s.status = 'pending' and s.created_at < now() - interval '30 days';
    get diagnostics v_subs_unpaid = row_count;

    delete from public.workspace_subscriptions s
     where (s.status in ('expired', 'unpaid') or (s.status = 'cancelled' and s.ends_at < now())
            or s.ended_early_at is not null)
       and greatest(s.ends_at, s.updated_at, s.created_at) < now() - interval '3 years'
       and not exists (select 1 from public.contract_payments p where p.subscription_id = s.id);
    get diagnostics v_subs = row_count;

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
      'pdf_payment_consents_unpaid',     v_consents_unpaid,
      'contract_payments',               v_payments,
      'pdf_payment_consents_paid',       v_consents_paid,
      'contract_right_purchases_unpaid', v_rights_unpaid,
      'contract_right_purchases',        v_rights,
      'workspace_subscriptions_unpaid',  v_subs_unpaid,
      'workspace_subscriptions',         v_subs,
      'contract_operation_runs',         v_runs,
      'workspace_activity',              v_activity,
      'llm_usage',                       v_llm,
      'admin_audit_log',                 v_audit,
      'contract_creations',              v_creations));
  end if;

  return query values
    ('pdf_payment_consents_unpaid',     v_consents_unpaid),
    ('contract_payments',               v_payments),
    ('pdf_payment_consents_paid',       v_consents_paid),
    ('contract_right_purchases_unpaid', v_rights_unpaid),
    ('contract_right_purchases',        v_rights),
    ('workspace_subscriptions_unpaid',  v_subs_unpaid),
    ('workspace_subscriptions',         v_subs),
    ('contract_operation_runs',         v_runs),
    ('workspace_activity',              v_activity),
    ('llm_usage',                       v_llm),
    ('admin_audit_log',                 v_audit),
    ('contract_creations',              v_creations);
end $$;
revoke execute on function private.purge_expired_records(boolean) from public, anon, authenticated, service_role;

commit;
