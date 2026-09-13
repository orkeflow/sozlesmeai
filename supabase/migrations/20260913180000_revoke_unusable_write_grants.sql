-- `authenticated` rolünden kullanılamayan yazma grant'lerini kaldır.
--
-- 2026-09-13'te sözleşme başına sınırlar eklenirken fark edildi: bu tablolar
-- `alter default privileges` turundan (20260908100000) ESKİ, o yüzden Supabase'in
-- varsayılan "her şeyi authenticated'a ver" grant'lerini üzerlerinde taşıyorlar.
--
-- KURAL: bir yazma ayrıcalığını, o komut için RLS politikası YOKSA kaldır.
-- Politika yoksa `authenticated` o komutu zaten çalıştıramaz (RLS reddeder),
-- dolayısıyla revoke DAVRANIŞI DEĞİŞTİRMEZ — yalnızca ileride biri izin veren
-- bir politika eklediğinde açılacak kapıyı şimdiden kapatır. Bu, savunma
-- derinliği; bugünkü bir açığın kapatılması değil.
--
-- TEK İSTİSNA VE ASIL SEBEP: **TRUNCATE**. RLS, TRUNCATE'i HİÇ kapsamaz —
-- politika yokluğu orada koruma sağlamaz, yalnızca ayrıcalığın kendisi sağlar.
-- `authenticated` bugün 13 tabloda TRUNCATE taşıyordu; bunun bugüne dek
-- sömürülememesinin tek sebebi PostgREST'in TRUNCATE'i HTTP'ye hiç
-- açmaması, yani koruma şema tarafında değil, sunucunun yüzeyinde duruyordu.
-- append-only üçlüsü (credit_ledger, workspace_activity, admin_audit_log)
-- ayrıca `_no_truncate` tetikleyicisiyle korunuyordu; diğer 10 tablo korunmuyordu.
--
-- GÜVENLİK GEREKÇESİ: tabloya yazan her tetikleyici SECURITY DEFINER
-- (tg_workspace_add_owner_membership -> workspace_members,
--  tg_credit_ledger_apply -> workspace_credits,
--  tg_contract_created_activity -> workspace_activity,
--  handle_new_user -> profiles), yani sahibin yetkisiyle çalışıyor ve bu
-- grant'lere ihtiyaç duymuyor. Yazan RPC'ler de (consume_credits,
-- refund_credits, admin_add_credits, grant_purchased_credits,
-- create_contract_version) SECURITY DEFINER. Kaldırılan hiçbir ayrıcalığın
-- uygulamada kullanıcısı yok.

revoke insert                                on public.admin_audit_log     from authenticated;
revoke delete, truncate                      on public.contract_documents  from authenticated;
revoke update, truncate                      on public.contract_findings   from authenticated;
revoke update, delete, truncate              on public.contract_messages   from authenticated;
revoke delete, truncate                      on public.contract_shares     from authenticated;
revoke insert, update, delete, truncate      on public.contract_types      from authenticated;
revoke update, delete, truncate              on public.contract_versions   from authenticated;
revoke truncate                              on public.contracts           from authenticated;
revoke insert                                on public.credit_ledger       from authenticated;
revoke insert, update, delete, truncate      on public.operation_costs     from authenticated;
revoke insert, update, delete, truncate      on public.platform_admins     from authenticated;
revoke insert, delete, truncate              on public.profiles            from authenticated;
revoke insert                                on public.workspace_activity  from authenticated;
revoke insert, update, delete, truncate      on public.workspace_credits   from authenticated;
revoke insert, update, delete, truncate      on public.workspace_members   from authenticated;
revoke delete, truncate                      on public.workspaces          from authenticated;

-- KASITLI OLARAK BIRAKILANLAR — hepsinin karşılığında bir RLS politikası var
-- ve uygulama bunları gerçekten kullanıyor:
--   contracts            insert/update/delete
--   contract_documents   insert/update
--   contract_findings    insert/delete
--   contract_messages    insert
--   contract_shares      insert/update
--   profiles             update
--   workspaces           insert/update
