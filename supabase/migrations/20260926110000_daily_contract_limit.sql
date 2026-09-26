-- Günlük sözleşme sınırı: kullanıcı başına kayan 24 saatte 5 yeni sözleşme
-- (2026-09-26). Şablondan ya da anlatarak — hepsi sayılır. Platform yöneticisi muaf.
--
-- NEDEN: aynı gün AI rotalarının bakiye kapısı kalktı (ödeme PDF'te). Sözleşme başına
-- kotalar tek sözleşmenin harcamasını sınırlıyor (~$4.80 en kötü) ama sözleşme SAYISINI
-- sınırlamıyordu; kayıtlı bir hesap sınırsız sözleşme açıp sınırsız API harcatabilirdi.
--
-- NEDEN VERİTABANINDA: `contracts_insert` politikası PostgREST'e açık. Sınır yalnızca
-- server action'da olsaydı istemci doğrudan insert ile atlardı.
--
-- NEDEN AYRI SAYAÇ TABLOSU: sayım `contracts`tan yapılsaydı `contracts_delete_admin`
-- (kişisel alanın sahibi admin) sil-yeniden-aç ile sayacı sıfırlardı. Sayaç `private`
-- şemasında: PostgREST'e açık değil ve istemci rollerine grant yok.
--
-- SAYILAN KİMLİK `auth.uid()`, `new.created_by` değil (politika ikisinin eşitliğini
-- zaten şart koşuyor). `auth.uid()` null ise (service role) sınır uygulanmaz.

create table private.contract_creations (
  user_id    uuid        not null,
  created_at timestamptz not null default now()
);
create index contract_creations_user_created_idx
  on private.contract_creations (user_id, created_at);
revoke all on private.contract_creations from public, anon, authenticated;

-- Pencere boş başlamasın: son 24 saatte açılmış sözleşmeler sayaca taşınır.
insert into private.contract_creations (user_id, created_at)
select created_by, created_at
from public.contracts
where created_by is not null
  and created_at > now() - interval '24 hours';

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

create trigger contracts_daily_limit
  before insert on public.contracts
  for each row execute function private.tg_contracts_daily_limit();
