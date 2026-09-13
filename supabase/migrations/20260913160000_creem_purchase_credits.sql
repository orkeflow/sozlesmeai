-- Creem ile kredi satın alma — tek yeni RPC, yeni tablo yok.
--
-- Bugüne dek bir bakiye yalnızca iki yoldan artıyordu: kayıttaki 1 kredilik
-- hediye (tg_workspace_add_owner_membership) ve admin panelindeki
-- admin_add_credits. Bu migration üçüncüyü ekliyor: ödeme sağlayıcısının
-- webhook'u.
--
-- SİPARİŞ/ÖDEME KAYDI İÇİN TABLO AÇILMIYOR. Creem merchant of record olarak
-- siparişin, faturanın ve KDV'nin kendi kaydını tutuyor; buradaki tek soru
-- "bu workspace'e kaç kredi yazıldı" ve onun cevabı zaten credit_ledger'da —
-- idempotency_key olarak Creem'in order id'si yazıldığı için satır, Creem
-- tarafındaki siparişe geri izlenebilir. İkinci bir kopya, append-only bir
-- defterin yanında ayrışmaya açık ikinci bir gerçek olurdu.

-- ── grant_purchased_credits ────────────────────────────────────────────────
-- admin_add_credits'in kardeşi; İKİ farkla:
--
--   1. YETKİ. admin_add_credits `authenticated`'e açık, çünkü gövdesinde
--      private.is_platform_admin() kontrolü var. Burada oturum YOK (webhook'u
--      Creem çağırır), dolayısıyla gövdede kontrol edilecek bir kimlik de yok.
--      Tek koruma grant'in kendisi: yalnızca service_role. `authenticated`
--      çağırabilseydi herkes kendine bedava kredi basardı.
--
--   2. AKTÖR. actor_id null — satırı yazan bir kullanıcı değil, sistem.
--      Kolon zaten nullable ve FK'siz (append-only defterin gereği,
--      20260908110000), yani silinen bir profil bu satırı yeniden yazamaz.
--
-- workspace_activity'ye BİLEREK yazmıyor: activity_kind.credits_granted'ın
-- mesajı `{name}` alıyor, yani "birisi kredi tanımladı" biçiminde kurulmuş.
-- Aktörü olmayan bir satır orada "— kredi tanımladı" diye görünürdü. Satın
-- almayı aktiviteye taşımak, önce o mesajın sistem varyantını yazmayı gerektirir.
create or replace function public.grant_purchased_credits(
  p_workspace_id uuid,
  p_amount integer,
  p_idempotency_key text,
  p_order_ref text default null
)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_balance integer;
begin
  -- Üst sınır admin_add_credits'ten (1.000.000) çok daha dar: bu yol bir
  -- ÖDEMEYE karşılık geliyor ve tek kredilik ürün satılıyor. Sağlayıcı
  -- tarafında bozuk/kötü niyetli bir units değeri buradan geçemesin.
  if p_amount is null or p_amount <= 0 or p_amount > 1000 then
    raise exception 'invalid_amount' using errcode = '22023';
  end if;

  -- Idempotency burada OPSİYONEL DEĞİL. Creem teslim edilemeyen webhook'u
  -- 5 kez deniyor (30 sn, 5 dk, 30 dk, 6 saat); anahtarsız bir çağrı aynı
  -- ödemeyi 5 kez kredilendirirdi.
  if p_idempotency_key is null or length(trim(p_idempotency_key)) = 0 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  if not exists (select 1 from public.workspaces where id = p_workspace_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  -- Kısa devre: aynı sipariş ikinci kez gelirse bakiye DEĞİŞMEDEN döner;
  -- çağıran 200 görür ve Creem yeniden denemeyi bırakır.
  if exists (select 1 from public.credit_ledger where idempotency_key = p_idempotency_key) then
    return coalesce((select balance from public.workspace_credits
                     where workspace_id = p_workspace_id), 0);
  end if;

  insert into public.credit_ledger
    (workspace_id, actor_id, entry_type, amount, reason, idempotency_key)
  values (p_workspace_id, null, 'grant', p_amount, 'purchase', p_idempotency_key);

  select balance into v_balance from public.workspace_credits where workspace_id = p_workspace_id;
  return v_balance;
end $function$;

-- `alter default privileges` (20260908100000) yeni fonksiyonları zaten
-- anon/authenticated'a kapatıyor; yine de açıkça yazılıyor — bu fonksiyonda
-- grant listesi TEK güvenlik sınırı, varsayılana güvenmek yetmez.
revoke execute on function public.grant_purchased_credits(uuid, integer, text, text)
  from public, anon, authenticated;
grant  execute on function public.grant_purchased_credits(uuid, integer, text, text)
  to service_role;

comment on function public.grant_purchased_credits(uuid, integer, text, text) is
  'Ödeme sağlayıcısı webhook''u için kredi yazar. Yalnızca service_role. '
  'Idempotency anahtarı sağlayıcının sipariş kimliğidir.';
