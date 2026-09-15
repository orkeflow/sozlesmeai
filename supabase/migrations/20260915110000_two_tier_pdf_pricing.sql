-- ÜRÜN KARARI (2026-09-15) — iki katmanlı, dolar bazlı fiyat.
--
--   AI ile üretilen sözleşmenin PDF'i     → 10 kredi  (liste fiyatı $9.99)
--   Şablondan üretilen sözleşmenin PDF'i  →  3 kredi  (liste fiyatı $2.99)
--
-- KREDİ ARTIK "1 SÖZLEŞME" DEĞİL, soyut bir birim: 1 kredi ≈ $1. Bu, 2026-09-10'da
-- (20260910120000_pay_as_you_go) kurulan "1 kredi = 1 sözleşme" eşitliğinin sonu.
-- Gerekçe iki üretim yolunun maliyetinin taban tabana zıt olması: AI yolu sözleşme
-- başına ~$0.78 tipik sağlayıcı maliyeti üretiyor, şablon yolu HİÇ LLM çağırmıyor
-- (actions/templates.ts) ve marjinal maliyeti ~$0. Tek etiket, şablon alıcısına
-- AI'yı sübvanse ettiriyordu.
--
-- Para birimi ve tutar BURADA YOK: Creem ürününde yaşıyor. Bu tablo yalnızca
-- "kaç birim" diyor — 20260907160000'in doktrini korunuyor.

-- ── 1) İki yeni işlem kodu ────────────────────────────────────────────────
-- per_contract_limit null: PDF zaten sözleşme başına BİR kez ücretlendiriliyor
-- (pdf/route.ts'in sabit pdf:<contract_id> idempotency anahtarı + consume_credits'in
-- kısa devresi). Sınır oraya gerekmez.
insert into public.operation_costs (operation, credits, is_placeholder, per_contract_limit)
values ('pdf_generate_ai',       10, false, null),
       ('pdf_generate_template',  3, false, null);

-- ── 2) Eski tek-fiyat satırı SİLİNİYOR ────────────────────────────────────
-- credit_ledger.reason bir FK değil, düz metin — silmek geçmişi bozmaz ve defterdeki
-- eski 'pdf_generate' satırları olduğu gibi kalır. (KNOWN_REASON_KEYS ve
-- messages/*.json bu anahtarı SAKLAMAYA devam eder; 'signup_starter_grant' ile aynı
-- gerekçe.) Canlıda böyle bir satır zaten hiç yok: hiç PDF üretilmedi.
--
-- Bırakmak DAHA tehlikeli olurdu: credits = 1 kalan bir satır, güncellenmeyi
-- unutulmuş herhangi bir çağrıyı 10 yerine 1 krediye geçirirdi. Silince
-- consume_credits 'unknown_operation' (22023) atar — fail closed.
delete from public.operation_costs where operation = 'pdf_generate';

-- ── 3) can_afford artık bilinmeyen işlemde KAPIYI AÇMIYOR ─────────────────
-- Eski gövde (20260908120000:240-250) maliyeti coalesce(...,0) ile okuyordu: var
-- olmayan bir işlem için eşik 0 çıkıyor, yani bakiyesi sıfır bir workspace bile
-- kapıdan geçiyordu. 2) adımı bu tuzağı CANLI hale getirir — silinen 'pdf_generate'i
-- soran bir rota kalsaydı kapı ardına kadar açılırdı — o yüzden aynı migration
-- içinde kapatılıyor.
--
-- Emsal: contract_operation_quota bilinmeyen işlemde SIFIR SATIR döndürüp çağıranı
-- reddettiriyor (20260913170000). can_afford artık aynı disiplinde.
--
-- `language sql` KORUNUYOR: raise etmek yerine false dönmek tercih edildi, çünkü bu
-- fonksiyon bir KAPI ve kapının bilmediği şeye "hayır" demesi doğru davranış. Gürültü
-- tarafı consume_credits'te zaten var: aynı bilinmeyen işlem oraya vardığında 22023
-- ile patlar. Yani sessiz reddetme + gürültülü gerçek düşüm.
create or replace function public.can_afford(p_workspace_id uuid, p_operation text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.operation_costs oc where oc.operation = p_operation)
     and coalesce((select wc.balance from public.workspace_credits wc
                   where wc.workspace_id = p_workspace_id), 0)
         >= coalesce((select oc.credits from public.operation_costs oc
                      where oc.operation = p_operation), 0)
     and private.current_workspace_role(p_workspace_id) in ('admin', 'editor');
$$;

revoke execute on function public.can_afford(uuid, text) from public, anon;
grant  execute on function public.can_afford(uuid, text) to authenticated;

-- ── 4) Şablon sözleşmeye AI SÜRÜMÜ yazılamaz — DB tarafı kemer ────────────
-- Birincil savunma rota kapıları (/turn, /review, /suggest, /interview, /draft şablon
-- origin'de 403 döner). Ama AI'ın sözleşmeye yazabildiği TEK yol
-- create_contract_version ve o zaten SECURITY DEFINER bir kapı — kuralı buraya da
-- koymak, bir rotanın unutulmasını SESSİZ BİR FİYAT HATASI olmaktan çıkarıp gürültülü
-- bir reddetmeye çevirir.
--
-- 'manual' serbest: şablon sözleşmesinde elle düzenleme AI değil, kullanıcının kendi
-- yazma eylemi — ve şablonun ilk sürümünü yazan da bu yol.
--
-- Gövdenin geri kalanı 20260911150000 ile BİREBİR aynı; cv. nitelemesi (42702 tuzağı)
-- ve OUT adları korunuyor — PostgREST yanıt şekli ve createContractVersionResultSchema
-- onlara bağlı.
create or replace function public.create_contract_version(
  p_contract_id     uuid,
  p_sections        jsonb,
  p_source          public.contract_version_source,
  p_idempotency_key text default null
)
returns table (version_id uuid, version_no integer, balance integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_origin  text;
  v_next    integer;
  v_balance integer;
  v_id      uuid;
begin
  select c.workspace_id, c.origin into v_workspace_id, v_origin
  from public.contracts c where c.id = p_contract_id for update;
  if v_workspace_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if private.current_workspace_role(v_workspace_id) not in ('admin', 'editor') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  -- YENİ (2026-09-15): şablon katmanı AI kapsamıyor.
  if v_origin = 'template' and p_source <> 'manual' then
    raise exception 'ai_not_available' using errcode = '42501';
  end if;

  select coalesce(max(cv.version_no), 0) + 1 into v_next
  from public.contract_versions cv where cv.contract_id = p_contract_id;

  v_balance := public.consume_credits(
    v_workspace_id,
    case when p_source = 'manual' then 'manual_edit'
         when v_next = 1          then 'draft_generate'
         else 'ai_edit' end,
    p_contract_id,
    p_idempotency_key);

  insert into public.contract_versions
    (contract_id, version_no, sections, source, created_by)
  values (p_contract_id, v_next, p_sections, p_source, (select auth.uid()))
  returning id into v_id;

  update public.contracts set current_version_id = v_id where id = p_contract_id;

  return query select v_id, v_next, v_balance;
end $$;

revoke execute on function public.create_contract_version(uuid, jsonb, public.contract_version_source, text)
  from public, anon;
grant execute on function public.create_contract_version(uuid, jsonb, public.contract_version_source, text)
  to authenticated;

-- NOT: kayıt deneme kredisinin 1'den 10'a çıkması BU DOSYADA DEĞİL. Ayrı bir
-- migration'a alındı (20260915120000_signup_grant_ten_credits.sql), çünkü bu iki
-- fiyat değişikliğinin aksine o GERİ ALINAMAZ (credit_ledger append-only) ve bir
-- repo dışı önkoşulu var: Supabase Auth'ta e-posta doğrulamasının açık olması.
-- Bu dosya o önkoşul beklenmeden uygulanabilir.
