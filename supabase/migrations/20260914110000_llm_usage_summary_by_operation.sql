-- Maliyet raporunu İŞLEME göre ayır.
--
-- NEDEN ŞİMDİ: admin_llm_usage_summary (20260913120000) provider+model'e göre
-- gruplandırıyor. Bu, iki yol da aynı model üzerinde çalışmadığı sürece
-- yeterliydi. Artık öyle değil: /review VE /draft'ın ikisi de
-- anthropic/claude-opus-5 üzerinde çalışıyor, yani raporda tek bir ayırt
-- edilemez satıra karışıyorlar.
--
-- Karışan şey tam olarak cevaplanması gereken soru: taslağı opus'ta üretmek
-- (çağrı başına ~₺13, gpt-5.1'de ~₺5) değdi mi? Bu sayı olmadan
-- LLM_PROVIDER_DRAFT geri dönüş kapağı körlemesine kullanılır.
--
-- Aynı gerekçe /turn ile /suggest için de geçerli (ikisi de gpt-5.1) ve
-- spec §29'un "AI cost / contract" KPI'ı işlem kırılımı olmadan
-- hesaplanamıyor.
--
-- DİKKAT — OUT adı / kolon adı çakışması: gövdedeki HER kolon `u.` ile
-- nitelenmiş kalmalı. create_contract_version'ı üç gün bozuk bırakan 42702
-- tuzağı bu (bkz. CLAUDE.md); niteleme kaldırılmamalı.
--
-- Dönüş şekli DEĞİŞİYOR (yeni kolon), bu yüzden önce drop gerekiyor:
-- `create or replace` bir `returns table` fonksiyonunun kolon listesini
-- değiştiremez.
drop function if exists public.admin_llm_usage_summary(timestamptz);

create function public.admin_llm_usage_summary(p_since timestamptz)
returns table (
  provider            text,
  model               text,
  operation           text,
  calls               bigint,
  input_tokens        bigint,
  output_tokens       bigint,
  cached_input_tokens bigint
)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_platform_admin() then
    raise exception 'admin_llm_usage_summary: yetkisiz';
  end if;

  return query
    select u.provider,
           u.model,
           u.operation,
           count(*)::bigint,
           coalesce(sum(u.input_tokens), 0)::bigint,
           coalesce(sum(u.output_tokens), 0)::bigint,
           coalesce(sum(u.cached_input_tokens), 0)::bigint
    from public.llm_usage u
    where u.created_at >= p_since
    group by u.provider, u.model, u.operation
    order by u.provider, u.model, u.operation;
end $$;

revoke execute on function public.admin_llm_usage_summary(timestamptz) from public, anon;
grant execute on function public.admin_llm_usage_summary(timestamptz) to authenticated;
