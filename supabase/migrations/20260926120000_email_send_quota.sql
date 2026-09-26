-- E-posta gönderim kotası (2026-09-26, Resend).
--
-- Uygulamanın kullanıcı adına dışarıya e-posta gönderdiği iki yol var ve ikisi de
-- kötüye kullanılabilir: sözleşmeyi e-postayla paylaşma (oturumlu, ama alıcıyı
-- kullanıcı seçiyor — spam aracı olabilir) ve iletişim formu (anonim). Günlük
-- sözleşme sınırının (20260926110000) kalıbı: sayaç istemcinin göremediği
-- `private` şemasında, sınırlar fonksiyonun içinde sabit — istemci seçemez.
--
--   share   → kullanıcı başına 24 saatte 10. Anahtar ZORLA auth.uid(): istemcinin
--             verdiği anahtar yok sayılır, yoksa her çağrıda yeni anahtar uydururdu.
--   contact → IP özeti başına 1 saatte 3. Anahtarı sunucu verir (sha256, ham IP
--             saklanmaz). Anonim çağrılabilir; başkasının özetini bilen biri onun
--             kotasını yakabilir — zararı bir saatlik bir form engeli, kabul edildi.
--
-- Eski satırlar her çağrıda fırsatçı olarak siliniyor (2 günden eski): tablo
-- büyümesin ve IP özetleri gereğinden uzun tutulmasın.

create table private.email_sends (
  kind        text        not null check (kind in ('share', 'contact')),
  subject_key text        not null,
  created_at  timestamptz not null default now()
);
create index email_sends_kind_key_created_idx
  on private.email_sends (kind, subject_key, created_at);
revoke all on private.email_sends from public, anon, authenticated;

create or replace function public.claim_email_send(p_kind text, p_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_key    text;
  v_limit  int;
  v_window interval;
  v_count  int;
begin
  if p_kind = 'share' then
    if (select auth.uid()) is null then
      raise exception 'unauthorized';
    end if;
    v_key := (select auth.uid())::text;
    v_limit := 10;
    v_window := interval '24 hours';
  elsif p_kind = 'contact' then
    if p_key is null or length(p_key) < 16 or length(p_key) > 128 then
      raise exception 'invalid_input';
    end if;
    v_key := p_key;
    v_limit := 3;
    v_window := interval '1 hour';
  else
    raise exception 'invalid_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_kind || ':' || v_key, 0));

  delete from private.email_sends where created_at < now() - interval '2 days';

  select count(*) into v_count
  from private.email_sends s
  where s.kind = p_kind
    and s.subject_key = v_key
    and s.created_at > now() - v_window;

  if v_count >= v_limit then
    return false;
  end if;

  insert into private.email_sends (kind, subject_key) values (p_kind, v_key);
  return true;
end $$;
revoke execute on function public.claim_email_send(text, text) from public;
grant execute on function public.claim_email_send(text, text) to anon, authenticated;
