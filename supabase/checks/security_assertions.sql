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

  -- 4) credit_ledger / workspace_activity / admin_audit_log üzerinde
  --    append-only tetikleyicisi var (hem update/delete hem truncate).
  foreach v_table in array array['credit_ledger', 'workspace_activity', 'admin_audit_log'] loop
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

  -- 5) workspace_credits üzerinde balance >= 0 kısıtı var.
  select count(*) into v_count
  from pg_constraint
  where conrelid = 'public.workspace_credits'::regclass
    and conname = 'workspace_credits_balance_nonneg';
  if v_count <> 1 then
    raise exception 'İDDİA BAŞARISIZ: workspace_credits_balance_nonneg kısıtı yok';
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

  -- 8) TEK PDF FİYATI: `pdf_generate` var ve iki katmanlı satırlar geri gelmemiş
  --    (20260920100000). İki yönlü bir iddia, çünkü iki ayrı sessiz hata var:
  --    satır yoksa her PDF 22023 ile patlar (ürün satılamaz); eski katman satırları
  --    geri gelirse güncellenmeyi unutulmuş bir çağrı 5 yerine 10 ya da 3 krediye
  --    geçer ve hiçbir yerde hata vermez.
  select count(*) into v_count from public.operation_costs where operation = 'pdf_generate';
  if v_count <> 1 then
    raise exception 'İDDİA BAŞARISIZ: tek fiyat satırı pdf_generate yok (bulunan: %)', v_count;
  end if;

  select count(*) into v_count from public.operation_costs
  where operation in ('pdf_generate_ai', 'pdf_generate_template');
  if v_count <> 0 then
    raise exception 'İDDİA BAŞARISIZ: iki katmanlı fiyat satırları geri gelmiş (bulunan: %)', v_count;
  end if;

  -- 9) can_afford BİLİNMEYEN İŞLEMDE KAPIYI AÇMIYOR.
  --    Eski gövde maliyeti coalesce(...,0) ile okuyordu: var olmayan bir işlem
  --    için eşik 0 çıkıyor, yani bakiyesi sıfır bir workspace bile geçiyordu.
  --    8) adımı bu tuzağı canlı hale getirdiği için birlikte kapatıldı; bu
  --    iddia `exists(...)` şartının geri alınmasına karşı duruyor.
  if public.can_afford('00000000-0000-0000-0000-000000000000'::uuid, 'boyle_bir_islem_yok') then
    raise exception 'İDDİA BAŞARISIZ: can_afford bilinmeyen işlemde true döndürdü';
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

  raise notice 'Tüm güvenlik iddiaları geçti.';
end $$;
