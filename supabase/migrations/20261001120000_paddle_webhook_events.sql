-- Paddle webhook olaylarının kaydı: olay düzeyinde idempotency (2026-10-01).
--
-- Aynı `event_id` ikinci kez gelirse (Paddle'ın tekrar denemesi, panelden
-- "Replay") webhook hiçbir şey yapmadan 200 döner. Ödeme düzeyindeki koruma
-- (`contract_payments.paddle_transaction_id` unique) yerinde kalıyor; bu tablo
-- onun ÖNÜNDE ikinci bir katman.
--
-- Satır yalnızca olay BAŞARIYLA işlendikten sonra yazılır: 5xx dönen bir
-- teslim kaydedilmez, Paddle'ın tekrar denemesi işlensin.
--
-- Yazma/okuma yalnızca service_role'ün iki SECURITY DEFINER RPC'siyle
-- (security_assertions.sql Assertion 9). `authenticated` için tek politika
-- platform yöneticisinin SELECT'i (Assertion 5 ve 6).

begin;

create table public.paddle_webhook_events (
  event_id     text        primary key,
  event_type   text        not null,
  processed_at timestamptz not null default now()
);
alter table public.paddle_webhook_events enable row level security;
create policy paddle_webhook_events_select on public.paddle_webhook_events
  for select to authenticated
  using (private.is_platform_admin());
revoke all on public.paddle_webhook_events from public, anon, authenticated;
grant select on public.paddle_webhook_events to authenticated;

create or replace function public.paddle_webhook_event_seen(p_event_id text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (select 1 from public.paddle_webhook_events e where e.event_id = p_event_id);
$function$;
revoke execute on function public.paddle_webhook_event_seen(text) from public, anon, authenticated;
grant execute on function public.paddle_webhook_event_seen(text) to service_role;

create or replace function public.record_paddle_webhook_event(p_event_id text, p_event_type text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if p_event_id is null or length(p_event_id) = 0 or length(p_event_id) > 128
     or p_event_type is null or length(p_event_type) = 0 or length(p_event_type) > 128 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  insert into public.paddle_webhook_events (event_id, event_type)
  values (p_event_id, p_event_type)
  on conflict (event_id) do nothing;
end $function$;
revoke execute on function public.record_paddle_webhook_event(text, text) from public, anon, authenticated;
grant execute on function public.record_paddle_webhook_event(text, text) to service_role;

commit;
