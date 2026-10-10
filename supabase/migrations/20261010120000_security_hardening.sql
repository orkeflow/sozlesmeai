-- Güvenlik sertleştirmesi (2026-10-10, security-audit run-1 "Öncelik 5").
-- 20261009120000'deki açık kapatmalarından ayrı: bunlar açık değil, savunma
-- derinliği.
--
-- 1) storage 'contracts' bucket'ı yalnızca PDF kabul eder, nesne başına 10 MB.
--    (Canlıdaki en büyük nesne 2026-10-10'da ~117 KB; tek MIME application/pdf.)
--
-- 2) get_shared_contract arşivlenmiş sözleşmeyi artık servis etmez. Arşivleme
--    "bu sözleşme ortadan kalksın" demek; açık kalan bir paylaşım bağlantısı
--    onu halka açık tutmaya devam ediyordu.
--
-- 3) KOLON YETKİLERİ. contracts_update ve workspaces_update_admin politikaları
--    satırı süzüyor ama kolon sınırı yoktu: bir editor `created_by`,
--    `workspace_id`, `current_version_id`, bir workspace admin'i `owner_id`,
--    `is_personal` yazabiliyordu. Tablo düzeyi UPDATE geri alınır, yalnızca
--    uygulamanın yazdığı kolonlar verilir:
--      contracts  → title, contract_type, status, archived_at
--                   (src/actions/contracts.ts, api/contracts/*, lib/ai/interview-turn.ts)
--      workspaces → name (bugün istemciden hiç UPDATE yok; ad değiştirme için pay)
--    `updated_at` tetikleyiciyle yazılır (NEW üzerinden, kolon yetkisi gerekmez);
--    current_version_id yalnızca SECURITY DEFINER create_contract_version'dan.
--
-- 4) BULGULAR YALNIZCA RPC İLE. contract_findings istemciden doğrudan
--    yazılabiliyordu; /suggest "AI ile onar" yolu bulgu metnini prompta
--    taşıdığı için "istemci metni prompta ulaşmaz" iddiası tutmuyordu.
--    replace_contract_findings tek yazma yolu: sürümün sözleşmenin EN SON
--    sürümü olduğunu doğrular, bölüm anahtarını o sürümdeki bölümlerle
--    eşleştirir, metni sınırlar. Doğrudan INSERT/DELETE grant'leri ve
--    politikaları kalkar.
--
-- 5) PAYLAŞIM E-POSTASI: kullanıcı başına 10/24 saate ek olarak alıcı başına
--    3/24 saat (anahtar: alıcı adresinin sha256'sı, sunucu üretir) ve tüm
--    platformda 300/24 saat tavan. destek@ adresinden spam/oltalama aktarımını
--    sınırlar. Boş anahtar (eski kod) alıcı kontrolünü atlar; yalnızca bu
--    RPC'yi çağıran sunucu eylemi e-posta gönderir.
--
-- Bu dosya YAZILDI, UYGULANMADI ve kodla AYNI dağıtımda uygulanmalı: (4)
-- doğrudan yazımı kapattığı için eski /review rotası bu migration'dan sonra
-- bulgu yazamaz. Uygulama: docs/supabase-ops.md (execute_sql + elle
-- schema_migrations satırı), ardından supabase/checks/security_assertions.sql.

begin;

-- ── 1) Bucket ─────────────────────────────────────────────────────────────
update storage.buckets
   set allowed_mime_types = '{application/pdf}',
       file_size_limit = 10485760
 where id = 'contracts';

-- ── 2) Paylaşım: arşivlenmiş sözleşme servis edilmez ───────────────────────
create or replace function public.get_shared_contract(p_token text)
returns table (contract_id uuid, title text, status public.contract_status, version_id uuid, sections jsonb, storage_path text)
language sql
stable security definer
set search_path to ''
as $function$
  select c.id, c.title, c.status, v.id, v.sections, d.storage_path
  from public.contract_shares s
  join public.contracts c on c.id = s.contract_id
  left join lateral (
    select cv.id, cv.sections from public.contract_versions cv
    where cv.contract_id = c.id order by cv.version_no desc limit 1
  ) v on true
  left join public.contract_documents d on d.version_id = v.id
  where s.token = p_token
    and char_length(p_token) between 16 and 128
    and s.revoked_at is null
    and (s.expires_at is null or s.expires_at > now())
    -- Onayı geri alınan (draft'a döndürülen) bir sözleşme artık halka açık
    -- kalmaz. Paylaşımın en son sürümü göstermesi (sürüme sabitlenmemesi)
    -- bilinçli olarak korunan bir ürün kararıdır, bkz. CLAUDE.md "Open items".
    and c.status in ('ready', 'shared')
    -- 20261010120000: arşivlenmiş sözleşme halka açık kalmaz.
    and c.archived_at is null;
$function$;

-- ── 3) Kolon yetkileri ─────────────────────────────────────────────────────
revoke update on public.contracts from authenticated;
grant update (title, contract_type, status, archived_at) on public.contracts to authenticated;

revoke update on public.workspaces from authenticated;
grant update (name) on public.workspaces to authenticated;

-- ── 4) Bulgular yalnızca RPC ile ───────────────────────────────────────────
create or replace function public.replace_contract_findings(
  p_contract_id uuid,
  p_version_id uuid,
  p_findings jsonb
)
returns table (id bigint, code text, severity public.finding_severity, section_key text, detail text)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_workspace_id uuid;
  v_latest uuid;
  v_sections jsonb;
begin
  select c.workspace_id into v_workspace_id from public.contracts c where c.id = p_contract_id;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if coalesce(private.current_workspace_role(v_workspace_id) in ('admin', 'editor'), false) is not true then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_findings is null or jsonb_typeof(p_findings) <> 'array' or jsonb_array_length(p_findings) > 100 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  -- Sürüm sözleşmenin EN SON sürümü olmalı; kontrol sırasında yeni sürüm
  -- yazıldıysa bulgular eskimiş bir metne aittir.
  select cv.id, cv.sections into v_latest, v_sections
  from public.contract_versions cv
  where cv.contract_id = p_contract_id
  order by cv.version_no desc limit 1;
  if v_latest is null or v_latest <> p_version_id then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  delete from public.contract_findings f where f.contract_id = p_contract_id;

  return query
  with ins as (
  insert into public.contract_findings as f (contract_id, version_id, code, severity, section_key, detail)
  select p_contract_id,
         p_version_id,
         left(x.code, 64),
         x.severity::public.finding_severity,
         case when exists (
                select 1 from jsonb_array_elements(v_sections) s where s->>'key' = x.section_key
              ) then x.section_key end,
         left(coalesce(x.detail, ''), 2000)
  from jsonb_to_recordset(p_findings) as x(code text, severity text, section_key text, detail text)
  where x.code is not null and length(x.code) > 0
    and x.severity in ('info', 'warning', 'error')
  returning f.id, f.code, f.severity, f.section_key, f.detail
  )
  select ins.id, ins.code, ins.severity, ins.section_key, ins.detail from ins order by ins.id;
end $function$;
revoke execute on function public.replace_contract_findings(uuid, uuid, jsonb) from public, anon;
grant execute on function public.replace_contract_findings(uuid, uuid, jsonb) to authenticated;

drop policy if exists contract_findings_insert on public.contract_findings;
drop policy if exists contract_findings_delete on public.contract_findings;
revoke insert, update, delete on public.contract_findings from authenticated;

-- ── 5) Paylaşım e-postası tavanları ────────────────────────────────────────
alter table private.email_sends drop constraint email_sends_kind_check;
alter table private.email_sends
  add constraint email_sends_kind_check check (kind in ('share', 'share_to', 'contact'));

create or replace function public.claim_email_send(p_kind text, p_key text)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_key    text;
  v_limit  int;
  v_window interval;
  v_count  int;
  v_to     text;
begin
  if p_kind = 'share' then
    if (select auth.uid()) is null then
      raise exception 'unauthorized';
    end if;
    v_key := (select auth.uid())::text;
    v_limit := 10;
    v_window := interval '24 hours';
    -- p_key: alıcı adresinin sha256'sı (64 hex). Boşsa alıcı kontrolü yok.
    if p_key is not null and length(p_key) > 0 then
      if p_key !~ '^[0-9a-f]{64}$' then
        raise exception 'invalid_input';
      end if;
      v_to := p_key;
    end if;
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

  if p_kind = 'share' then
    -- Platform geneli tavan: tek bir kilit altında sayılır.
    perform pg_advisory_xact_lock(hashtextextended('share:*', 0));
    select count(*) into v_count
    from private.email_sends s
    where s.kind = 'share' and s.created_at > now() - interval '24 hours';
    if v_count >= 300 then
      return false;
    end if;

    if v_to is not null then
      perform pg_advisory_xact_lock(hashtextextended('share_to:' || v_to, 0));
      select count(*) into v_count
      from private.email_sends s
      where s.kind = 'share_to' and s.subject_key = v_to
        and s.created_at > now() - interval '24 hours';
      if v_count >= 3 then
        return false;
      end if;
      insert into private.email_sends (kind, subject_key) values ('share_to', v_to);
    end if;
  end if;

  insert into private.email_sends (kind, subject_key) values (p_kind, v_key);
  return true;
end $function$;
revoke execute on function public.claim_email_send(text, text) from public;
grant execute on function public.claim_email_send(text, text) to anon, authenticated;

commit;
