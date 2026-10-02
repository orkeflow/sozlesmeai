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
                        'paddle_webhook_events')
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
  --    başkasının ödemesini iade edilmiş gösterebilir ya da gelecek bir
  --    webhook olayını "işlendi" diye işaretleyip yutturabilir (20261001120000).
  select count(*) into v_count
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in ('record_contract_payment', 'record_contract_refund',
                      'paddle_webhook_event_seen', 'record_paddle_webhook_event')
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

  raise notice 'Tüm güvenlik iddiaları geçti.';
end $$;
