-- E-posta teslim kilidi (2026-12-11, Resend → Gmail API).
--
-- Resend `Idempotency-Key` başlığıyla aynı anahtarlı ikinci gönderimi 24 saat
-- boyunca yutuyordu. Gmail API'de böyle bir başlık yok. Ödeme webhook'unun
-- tekrar teslimleri yasal bir bildirimi (abonelik başladı / iptal edildi,
-- "ödemen alındı") iki kez göndermesin diye anahtar burada bir kez "alınır".
--
--   claim_email_delivery(key)   → true: ilk kez, gönder. false: zaten alınmış, gönderme.
--   release_email_delivery(key) → gönderim başarısız oldu; kilit bırakılır ki
--                                 bir sonraki tekrar teslim yeniden denesin.
--
-- YALNIZCA service_role çağırır (ödeme webhook'u). authenticated'e açık olsaydı
-- bir kullanıcı başkasının anahtarını (`subscription-started:ls:sub:<id>`) önceden
-- alıp o kişinin yasal bildirimini bastırabilirdi.
--
-- Satırlar 30 gün sonra her çağrıda fırsatçı olarak silinir: Lemon Squeezy bir
-- olayı en çok birkaç gün yeniden dener; tablo büyümesin.

create table private.email_deliveries (
  idempotency_key text        primary key check (length(idempotency_key) between 1 and 200),
  created_at      timestamptz not null default now()
);
revoke all on private.email_deliveries from public, anon, authenticated;

create or replace function public.claim_email_delivery(p_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_inserted int;
begin
  if p_key is null or length(p_key) < 1 or length(p_key) > 200 then
    raise exception 'invalid_input';
  end if;

  delete from private.email_deliveries where created_at < now() - interval '30 days';

  insert into private.email_deliveries (idempotency_key)
  values (p_key)
  on conflict (idempotency_key) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$$;

create or replace function public.release_email_delivery(p_key text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from private.email_deliveries where idempotency_key = p_key;
end;
$$;

revoke all on function public.claim_email_delivery(text) from public, anon, authenticated;
revoke all on function public.release_email_delivery(text) from public, anon, authenticated;
grant execute on function public.claim_email_delivery(text) to service_role;
grant execute on function public.release_email_delivery(text) to service_role;
