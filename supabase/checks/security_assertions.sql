-- Migration DEĞİL — elle çalıştırılan bir denetim betiği. Migration'lar
-- uygulandıktan sonra SQL editöründe (postgres rolüyle) çalıştırılır.
-- Her blok bir iddiayı test eder; iddia yanlışsa `raise exception` atar.
-- Sessizce bitmesi (çıktı vermeden tamamlanması) "hepsi geçti" demektir.
--
-- CLAUDE.md → "## Database security" bölümünde ne zaman çalıştırılacağı
-- açıklanır: her yeni migration'dan sonra ve düzenli aralıklarla
-- (ör. deploy öncesi) elle çalıştırılması önerilir.

do $$
declare
  v_count integer;
  v_table text;
begin

  -- 1) public şemasında RLS'i kapalı tablo yok.
  select count(*) into v_count
  from pg_tables t
  join pg_class c on c.relname = t.tablename and c.relnamespace = 'public'::regnamespace
  where t.schemaname = 'public' and not c.relrowsecurity;
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: public şemasında RLS kapalı % tablo var', v_count;
  end if;

  -- 2) anon rolüne hiçbir tabloda doğrudan grant yok (RPC üzerinden erişim ayrı).
  select count(*) into v_count
  from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'anon';
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: anon rolüne % tablo grant''i var', v_count;
  end if;

  -- 3) search_path set edilmemiş SECURITY DEFINER fonksiyonu yok (arama
  --    yolu enjeksiyonuna karşı — her SECURITY DEFINER `set search_path = ''`
  --    taşımalı).
  select count(*) into v_count
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private')
    and p.prosecdef  -- security definer
    and not exists (
      select 1 from unnest(coalesce(p.proconfig, array[]::text[])) cfg
      where cfg like 'search_path=%'
    );
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: search_path set edilmemiş % SECURITY DEFINER fonksiyonu var', v_count;
  end if;

  -- 4) contract_operation_runs / workspace_activity / admin_audit_log üzerinde
  --    append-only tetikleyicisi var (hem update/delete hem truncate).
  --    (eski bakiye defteri bu listedeydi; 20260930120000 ile düşürüldü.)
  foreach v_table in array array['contract_operation_runs', 'workspace_activity', 'admin_audit_log'] loop
    select count(*) into v_count
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    where c.relname = v_table and c.relnamespace = 'public'::regnamespace
      and t.tgname in (v_table || '_append_only', v_table || '_no_truncate')
      and not t.tgisinternal;
    if v_count <> 2 then
      raise exception 'İDDİA BAŞARISIZ: %.append_only/no_truncate tetikleyicileri eksik (bulunan: %)', v_table, v_count;
    end if;
  end loop;

  -- 5) Ödeme ve onay tablolarında yalnızca SELECT politikası var
  --    (20260930120000). Ödemeyi yazan/kaldıran tek yol service_role'ün
  --    webhook RPC'leri; bir üyenin kendi sözleşmesini "ödenmiş" yapabilmesi
  --    PDF'i bedava yapardı.
  select count(*) into v_count
  from pg_policies p
  where p.schemaname = 'public'
    and p.tablename in ('contract_payments', 'pdf_payment_consents', 'contract_operation_runs',
                        'contract_right_purchases', 'workspace_subscriptions')
    and p.cmd <> 'SELECT';
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: ödeme/onay/sayaç tablolarında % yazma politikası var', v_count;
  end if;

  -- 6) Her public tablosunda en az bir RLS politikası var (RLS açık ama
  --    politikasız bir tablo = herkese kapalı görünür ama asıl niyet
  --    unutulmuş bir politika olabilir; bilinçli "politikasız" tablo yok).
  select count(*) into v_count
  from pg_tables t
  where t.schemaname = 'public'
    and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename);
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: % tabloda hiç RLS politikası yok', v_count;
  end if;

  -- 7) `authenticated` rolünde, karşılığında RLS politikası OLMAYAN hiçbir
  --    yazma ayrıcalığı yok (20260913180000). İki ayrı şeyi birden korur:
  --    a) politikasız INSERT/UPDATE/DELETE grant'i bugün kullanılamaz ama
  --       ileride biri izin veren bir politika eklediğinde sessizce açılır;
  --    b) TRUNCATE'i RLS HİÇ kapsamaz — orada tek koruma ayrıcalığın kendisi,
  --       ve bu sorgu (hiçbir polcmd TRUNCATE'e eşlenmediği için) her TRUNCATE
  --       grant'ini yakalar.
  select count(*) into v_count
  from information_schema.role_table_grants g
  where g.table_schema = 'public'
    and g.grantee = 'authenticated'
    and g.privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE')
    and not exists (
      select 1
      from pg_policy p
      join pg_class c on c.oid = p.polrelid
      where c.relnamespace = 'public'::regnamespace
        and c.relname = g.table_name
        and (p.polcmd = '*' or
             case p.polcmd when 'a' then 'INSERT' when 'w' then 'UPDATE'
                           when 'd' then 'DELETE' end = g.privilege_type)
    );
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: authenticated rolünde politikasız % yazma ayrıcalığı var', v_count;
  end if;

  -- 8) SÖZLEŞME BAŞINA SINIRLAR veri olarak duruyor (operation_limits,
  --    20260930120000). Beş AI işleminin satırı ve sınırı olmalı: satır yoksa
  --    kota sorusu sıfır satır döner ve rota işlemi reddeder (ürün çalışmaz);
  --    sınır null olursa sağlayıcı harcaması sessizce sınırsızlaşır.
  select count(*) into v_count from public.operation_limits
  where operation in ('ai_turn', 'interview_turn', 'draft_generate', 'risk_check', 'ai_suggest')
    and per_contract_limit is not null;
  if v_count <> 5 then
    raise exception 'İDDİA BAŞARISIZ: AI işlemlerinin sözleşme başına sınırı eksik (bulunan: %)', v_count;
  end if;

  -- 9) Ödeme RPC'lerini YALNIZCA service_role çalıştırabilir. `authenticated`
  --    ya da `anon` bunlara erişirse herkes bir sözleşmeyi ödenmiş yapabilir,
  --    başkasının ödemesini iade edilmiş gösterebilir. (Webhook olay RPC'leri
  --    20261002110000 ile kaldırıldı; yeni sağlayıcının olay kaydı eklenirse
  --    adları bu listeye girmeli.)
  select count(*) into v_count
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in ('record_contract_payment', 'record_contract_refund',
                      'record_rights_purchase', 'record_rights_refund', 'record_subscription_state')
    and (has_function_privilege('authenticated', p.oid, 'EXECUTE')
         or has_function_privilege('anon', p.oid, 'EXECUTE'));
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: ödeme RPC''lerinden % tanesi service_role dışına açık', v_count;
  end if;

  -- 10) contracts.origin DEĞİŞMEZ (20260915100000).
  --     2026-09-20'den beri bu kolon fiyat belirlemiyor (tek fiyat), yalnızca
  --     sözleşmenin hangi yoldan doğduğunun KAYDI. Tetikleyici o kaydın tek
  --     teminatı: contracts_update politikası her admin/editor'e tüm kolonları
  --     açıyor ve köken bilgisi başka hiçbir kolondan türetilemiyor.
  select count(*) into v_count
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  where c.relnamespace = 'public'::regnamespace
    and c.relname = 'contracts'
    and t.tgname = 'contracts_immutable_origin'
    and not t.tgisinternal;
  if v_count <> 1 then
    raise exception 'İDDİA BAŞARISIZ: contracts_immutable_origin tetikleyicisi yok';
  end if;

  -- 11) profiles üzerinde `authenticated` yalnızca full_name ve locale'i
  --     güncelleyebilir (20261002100000). `email` istemciden yazılabilirse
  --     paylaşım e-postasındaki gönderen kimliği ve ödeme e-postasının alıcısı
  --     sahtelenebilir. has_column_privilege tablo düzeyindeki grant'i de sayar,
  --     yani geri alınmamış bir tablo UPDATE'i burada yakalanır.
  select count(*) into v_count
  from unnest(array['id', 'email', 'created_at', 'updated_at']) as c(col)
  where has_column_privilege('authenticated', 'public.profiles', c.col, 'UPDATE');
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: authenticated profiles''ta % korumalı kolonu güncelleyebiliyor', v_count;
  end if;
  select count(*) into v_count
  from unnest(array['full_name', 'locale']) as c(col)
  where not has_column_privilege('authenticated', 'public.profiles', c.col, 'UPDATE');
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: authenticated profiles''ta full_name/locale güncelleyemiyor (% kolon)', v_count;
  end if;

  -- 12) Rol kontrolü fail-closed (20261009120000). `current_workspace_role(...)
  --     not in (...)` üye olmayan için NULL'dır ve plpgsql IF NULL'ı false sayar:
  --     raise atlanır, kayıtlı her kullanıcı başkasının sözleşmesine yazar. Doğru
  --     biçim `coalesce(... in (...), false) is not true`. Davranışsal karşılığı
  --     dosyanın sonundaki 13. blok.
  select count(*) into v_count
  from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and p.prosrc ~* 'current_workspace_role\([^)]*\)\s+not\s+in';
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: % public fonksiyonu rolü NULL''a açık "not in" ile denetliyor', v_count;
  end if;

  -- 14) contracts / workspaces kolon yetkileri (20261010120000). Politikalar
  --     satırı süzer, kolonu değil: tablo düzeyi bir UPDATE grant'i geri
  --     gelirse bir editor created_by/workspace_id/current_version_id, bir
  --     workspace admin'i owner_id/is_personal yazabilir.
  select count(*) into v_count
  from (values ('contracts', 'id'), ('contracts', 'workspace_id'), ('contracts', 'created_by'),
               ('contracts', 'current_version_id'), ('contracts', 'origin'), ('contracts', 'created_at'),
               ('workspaces', 'id'), ('workspaces', 'owner_id'), ('workspaces', 'is_personal'),
               ('workspaces', 'slug'), ('workspaces', 'created_at')) as c(tbl, col)
  where has_column_privilege('authenticated', 'public.' || c.tbl, c.col, 'UPDATE');
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: authenticated contracts/workspaces''ta % korumalı kolonu güncelleyebiliyor', v_count;
  end if;

  -- 15) contract_findings yalnızca replace_contract_findings ile yazılır
  --     (20261010120000): /suggest "AI ile onar" bulgu metnini prompta taşıyor.
  select count(*) into v_count
  from unnest(array['INSERT', 'UPDATE', 'DELETE']) as p(priv)
  where has_table_privilege('authenticated', 'public.contract_findings', p.priv);
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: authenticated contract_findings''e doğrudan % yazma yetkisine sahip', v_count;
  end if;

  -- 16) Saklama süresi silmesi ve hesap kapatma (20261013120000).
  --     purge_expired_records append-only tablolardan silebilen TEK yol:
  --     API rollerinden (service_role dahil) hiçbiri çalıştıramamalı.
  --     record_account_closure auth e-postasını ezer: yalnızca service_role.
  select count(*) into v_count
  from (values ('anon'), ('authenticated'), ('service_role')) as r(role)
  where has_function_privilege(r.role, 'private.purge_expired_records(boolean)', 'EXECUTE');
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: purge_expired_records % API rolüne açık', v_count;
  end if;
  select count(*) into v_count
  from (values ('anon'), ('authenticated')) as r(role)
  where has_function_privilege(r.role, 'public.record_account_closure(uuid, jsonb)', 'EXECUTE');
  if v_count > 0 then
    raise exception 'İDDİA BAŞARISIZ: record_account_closure % istemci rolüne açık', v_count;
  end if;
  select count(*) into v_count
  from pg_proc p
  where p.oid in ('private.purge_expired_records(boolean)'::regprocedure,
                  'public.record_account_closure(uuid, jsonb)'::regprocedure)
    and p.prosecdef;
  if v_count <> 2 then
    raise exception 'İDDİA BAŞARISIZ: purge/kapatma fonksiyonlarından % tanesi SECURITY DEFINER', v_count;
  end if;

  -- 17) Aylık imha işi zamanlanmış ve etkin. Koşmazsa Politika'daki süreler
  --     yanlış olur (Yönetmelik m. 11).
  select count(*) into v_count
  from cron.job j
  where j.jobname = 'retention-purge' and j.active
    and j.command ilike '%purge_expired_records(false)%';
  if v_count <> 1 then
    raise exception 'İDDİA BAŞARISIZ: retention-purge cron işi yok ya da etkin değil';
  end if;

  raise notice 'Tüm güvenlik iddiaları geçti.';
end $$;

-- 13) DAVRANIŞSAL: üye olmayan bir kullanıcı ve (varsa) bir viewer, sözleşme
--     yazan on RPC'nin (hak/abonelik RPC'leri 20261015120000) her birinde
--     42501 almalı. Kendi transaction'ında koşar ve ROLLBACK ile biter — hiçbir
--     satır kalmaz. Sözleşme yoksa atlanır.
begin;
select set_config('assert.cid', coalesce((select id::text from public.contracts order by created_at desc limit 1), ''), true);
select set_config('assert.viewer', coalesce((
  select m.user_id::text from public.workspace_members m
  join public.contracts c on c.workspace_id = m.workspace_id
  where m.role = 'viewer' limit 1), ''), true);
select set_config('assert.viewer_cid', coalesce((
  select c.id::text from public.workspace_members m
  join public.contracts c on c.workspace_id = m.workspace_id
  where m.user_id::text = current_setting('assert.viewer') and m.role = 'viewer' limit 1), ''), true);
-- Niyet RPC'leri çalışma alanı alır (20261015120000); sözleşmenin alanı.
select set_config('assert.ws', coalesce((
  select workspace_id::text from public.contracts where id::text = current_setting('assert.cid')), ''), true);
select set_config('assert.viewer_ws', coalesce((
  select workspace_id::text from public.contracts where id::text = current_setting('assert.viewer_cid')), ''), true);
set local role authenticated;
do $$
declare
  v_probe record;
  v_fn text;
  v_state text;
begin
  for v_probe in
    select 'yabancı' as who, gen_random_uuid()::text as uid, current_setting('assert.cid') as cid,
           current_setting('assert.ws') as ws
    union all
    select 'viewer', current_setting('assert.viewer'), current_setting('assert.viewer_cid'),
           current_setting('assert.viewer_ws')
  loop
    continue when v_probe.uid = '' or v_probe.cid = '';
    perform set_config('request.jwt.claims',
      json_build_object('sub', v_probe.uid, 'role', 'authenticated')::text, true);
    foreach v_fn in array array['create_contract_version', 'record_contract_operation',
                                'reserve_contract_operation', 'record_pdf_consent', 'mark_pdf_delivered',
                                'spend_contract_right', 'create_rights_intent',
                                'create_subscription_intent', 'unlock_contract_with_subscription',
                                'request_subscription_end_now']
    loop
      v_state := 'ok';
      begin
        case v_fn
          when 'create_contract_version' then
            perform public.create_contract_version(v_probe.cid::uuid, '[]'::jsonb, 'manual', 'assert-' || gen_random_uuid());
          when 'record_contract_operation' then
            perform public.record_contract_operation(v_probe.cid::uuid, 'ai_turn', 'assert-' || gen_random_uuid());
          when 'reserve_contract_operation' then
            perform public.reserve_contract_operation(v_probe.cid::uuid, 'ai_turn', 'assert-' || gen_random_uuid());
          when 'record_pdf_consent' then
            perform public.record_pdf_consent(v_probe.cid::uuid, 'assert');
          when 'mark_pdf_delivered' then
            perform public.mark_pdf_delivered(v_probe.cid::uuid);
          when 'spend_contract_right' then
            perform public.spend_contract_right(v_probe.cid::uuid, gen_random_uuid());
          when 'create_rights_intent' then
            perform public.create_rights_intent(v_probe.ws::uuid, 1, 'assert');
          when 'create_subscription_intent' then
            perform public.create_subscription_intent(v_probe.ws::uuid, 'assert');
          when 'unlock_contract_with_subscription' then
            perform public.unlock_contract_with_subscription(v_probe.cid::uuid);
          when 'request_subscription_end_now' then
            perform public.request_subscription_end_now(v_probe.ws::uuid);
        end case;
      exception when others then
        v_state := sqlstate;
      end;
      if v_state <> '42501' then
        raise exception 'İDDİA BAŞARISIZ: % kullanıcı %(…) çağrısında 42501 yerine % aldı', v_probe.who, v_fn, v_state;
      end if;
    end loop;
  end loop;
  raise notice 'Davranışsal rol iddiası geçti.';
end $$;
rollback;

-- 18) DAVRANIŞSAL: append-only istisnası API rollerine kapalı (20261013120000).
--     Bayrak kurulmuş olsa bile service_role, append-only tablolarda 0
--     satırlık bir DELETE'te tetikleyiciden `append_only` almalı (current_user
--     postgres değil). Bayraksız postgres da almalı. ROLLBACK ile biter.
--     İlk koşu 2026-10-13: altı denemenin altısı `42501 append_only`.
begin;
do $$
declare
  v_table text;
  v_state text;
begin
  foreach v_table in array array['contract_operation_runs', 'workspace_activity', 'admin_audit_log'] loop
    v_state := 'ok';
    begin
      execute format('delete from public.%I where false', v_table);
    exception when others then
      v_state := sqlerrm;
    end;
    -- postgres tablo sahibi: yetki engeli yok, reddeden tetikleyici olmalı.
    if v_state <> 'append_only' then
      raise exception 'İDDİA BAŞARISIZ: bayraksız postgres %.DELETE için append_only yerine % aldı', v_table, v_state;
    end if;
  end loop;
end $$;
select set_config('app.retention_purge', 'on', true);
set local role service_role;
do $$
declare
  v_table text;
  v_state text;
begin
  foreach v_table in array array['contract_operation_runs', 'workspace_activity', 'admin_audit_log'] loop
    v_state := 'ok';
    begin
      execute format('delete from public.%I where false', v_table);
    exception when others then
      v_state := sqlerrm;
    end;
    if v_state <> 'append_only' then
      raise exception 'İDDİA BAŞARISIZ: bayraklı service_role %.DELETE için append_only yerine % aldı', v_table, v_state;
    end if;
  end loop;
  raise notice 'Append-only istisnası API rollerine kapalı.';
end $$;
rollback;

-- 19) E-posta teslim kilidi yalnızca service_role'e açık (20261211120000).
--     authenticated çağırabilseydi başkasının yasal bildirimini (abonelik
--     başladı/iptal) anahtarını önceden alarak bastırabilirdi.
do $$
declare
  v_fn   text;
  v_role text;
begin
  foreach v_fn in array array['public.claim_email_delivery(text)', 'public.release_email_delivery(text)'] loop
    foreach v_role in array array['anon', 'authenticated'] loop
      if has_function_privilege(v_role, v_fn, 'execute') then
        raise exception 'İDDİA BAŞARISIZ: % rolü % fonksiyonunu çağırabiliyor', v_role, v_fn;
      end if;
    end loop;
    if not has_function_privilege('service_role', v_fn, 'execute') then
      raise exception 'İDDİA BAŞARISIZ: service_role % fonksiyonunu çağıramıyor', v_fn;
    end if;
  end loop;
  raise notice 'E-posta teslim kilidi yalnızca service_role''e açık.';
end $$;
