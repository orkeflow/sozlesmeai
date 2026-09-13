-- Sözleşme başına çalıştırma sınırı — /review ve /suggest için.
--
-- NEDEN: bu iki işlem 0 kredi (20260910120000_pay_as_you_go) ve bugüne dek
-- HİÇBİR sınırları yoktu. Bir kullanıcı aynı sözleşmede risk kontrolünü
-- istediği kadar çalıştırabiliyordu; her çalıştırma gerçek sağlayıcı token'ı
-- yakıyor ama gelire hiçbir şey eklemiyor (ücret PDF'te düşüyor ve sözleşme
-- başına BİR kez). Yani sözleşme başına API maliyetinin ÜST SINIRI yoktu.
--
-- Bu bir fiyat sorunu değil: sınırsız bir maliyete karşı hiçbir etiket
-- çalışmaz. ₺149'u ₺199 yapmak, risk kontrolünü 50 kez çalıştıran kullanıcıyı
-- kârlı hâle getirmez; sınır getirir.

-- ── 1) Sınır, kredinin yanında ──────────────────────────────────────────────
-- Ayrı bir tablo açılmıyor: operation_costs zaten "işlem başına politika"
-- tablosu ve `credits` orada zaten VERİ olarak duruyor. Sınır da öyle —
-- değiştirmek bir migration, kod dağıtımı değil (CLAUDE.md'nin işlem kredi
-- maliyeti için söylediğinin aynısı).
--
-- null = sınırsız. pdf_generate ve düzenleme işlemleri null kalır: pdf zaten
-- ücretli ve sözleşme başına bir kez tahsil ediliyor, manuel/AI düzenleme ise
-- kullanıcının kendi yazma eylemi.
alter table public.operation_costs
  add column per_contract_limit integer
    check (per_contract_limit is null or per_contract_limit > 0);

comment on column public.operation_costs.per_contract_limit is
  'Sözleşme başına azami başarılı çalıştırma. null = sınırsız.';

update public.operation_costs
   set per_contract_limit = 5
 where operation in ('risk_check', 'ai_suggest');

-- ── 2) Kota sorgusu ─────────────────────────────────────────────────────────
-- SAYAÇ KAYNAĞI credit_ledger. Alternatif llm_usage'dı ve ELENDİ: o tablo
-- telemetri, sağlayıcı usage döndürmezse recordLlmUsage HİÇBİR ŞEY yazmıyor
-- (CLAUDE.md "Telemetry is not an audit table"), yani eksik sayardı — ve
-- eksik sayan bir sınır, sınır değildir. credit_ledger ise append-only, her
-- başarılı çağrı için tam bir satır taşıyor (idempotency anahtarı çağrı başına
-- randomUUID, bkz. review/suggest route'ları) ve contract_id ile reason zaten
-- consume_credits tarafından yazılıyor.
--
-- Geri alınmış (refund) bir çalıştırma yine SAYILIR: refund ayrı bir satır
-- yazıyor, consume satırını silmiyor — ve zaten token'lar yanmış oluyor.
--
-- SECURITY DEFINER DEĞİL. Gerek yok: credit_ledger_select politikası zaten
-- kullanıcıyı kendi workspace'leriyle sınırlıyor, operation_costs_select ise
-- herkese açık. Definer yapmak, başkasının sözleşmesinin çalıştırma sayısını
-- sızdırmamak için ayrıca üyelik kontrolü yazmayı gerektirirdi; RLS bunu
-- bedavaya yapıyor. Başkasının sözleşmesi için sorgulandığında used = 0 döner,
-- bu da bilgi sızdırmaz (o sözleşmeye erişimi zaten yok).
--
-- `language sql` + her kolon nitelenmiş: `returns table` OUT adları
-- (used/quota/allowed) plpgsql'de kapsama girip 42702 tuzağını kurardı
-- (create_contract_version'ın üç gün bozuk kalmasının sebebi). Lateral'ın
-- kolonu bilerek `run_count` diye adlandırıldı, OUT adlarından hiçbiriyle
-- çakışmasın diye.
create or replace function public.contract_operation_quota(
  p_contract_id uuid,
  p_operation text
)
returns table (used integer, quota integer, allowed boolean)
language sql
stable
set search_path to ''
as $function$
  select
    q.run_count                                                        as used,
    oc.per_contract_limit                                              as quota,
    (oc.per_contract_limit is null or q.run_count < oc.per_contract_limit) as allowed
  from public.operation_costs oc
  cross join lateral (
    select count(*)::integer
    from public.credit_ledger cl
    where cl.contract_id = p_contract_id
      and cl.reason      = p_operation
      and cl.entry_type  = 'consume'
  ) as q(run_count)
  where oc.operation = p_operation;
$function$;

revoke execute on function public.contract_operation_quota(uuid, text) from public, anon;
grant  execute on function public.contract_operation_quota(uuid, text) to authenticated;

comment on function public.contract_operation_quota(uuid, text) is
  'Sözleşme başına çalıştırma kotası — can_afford gibi ucuz bir ön kapı. '
  'Bilinmeyen işlem için SIFIR satır döner; çağıran bunu reddetme olarak işler.';
