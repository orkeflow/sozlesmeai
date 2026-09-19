-- Kayıt deneme kredisi: 10 → 3 (2026-09-19 fiyat denetimi).
--
-- 20260915120000 bunu 1'den 10'a çıkarmıştı. O tarihteki gerekçe iki ayaklıydı ve
-- bugün ikisi de geçerli değil:
--
--   (1) "1 kredi yeni ölçekte HİÇBİR ŞEYE yetmiyor" — doğruydu, ama çözümü 10 değil 3.
--       3 kredi, pdf_generate_template'in eşiğine TAM oturuyor: kullanıcı şablonu
--       doldurur, PDF'ini indirir, ürünü uçtan uca yaşar. Marjinal maliyeti ~$0,
--       çünkü şablon yolu hiç LLM çağırmıyor (actions/templates.ts).
--
--   (2) "AI katmanı ürünün vitrini, denenmeyen katman dönüşmez" — o işi 2026-09-19'da
--       eklenen landing demosu devraldı (components/landing/demo-section.tsx):
--       hesapsız, oturumsuz, gerçek görüşme motoruyla ve gerçek bir A4 belgeyle,
--       ziyaretçi başına $0. Vitrin artık hediyenin görevi değil.
--
-- ASIL SEBEP: 10 kredi = tam bir AI sözleşmesi = $9.99 liste. Bu ürün TEK KULLANIMLIK
-- (kira sözleşmesini yapan bir daha gelmiyor), dolayısıyla abonelik ürünlerindeki
-- bedava katmandan farklı olarak hediye, dönüşümü beslemiyor — dönüşümün YERİNE
-- geçiyor. Tek sözleşme ihtiyacı olan kullanıcı hiçbir zaman ödeme yapmıyordu.
--
-- SONUÇ, bilinerek: can_afford('pdf_generate_ai') eşiği 10 olduğu için beş AI rotası
-- yeni kullanıcıya KAPALI. Bu bir yan etki değil, kararın kendisi — AI katmanı ödeme
-- duvarının arkasında, şablon katmanı bedava denenebilir.
--
-- GEÇMİŞE DOKUNMUYOR: credit_ledger append-only, basılmış +10 satırları olduğu gibi
-- kalıyor ve backfill YOK — 20260915120000'in "kayıt hediyesi bir OLAY" gerekçesi
-- aynen geçerli. Gerekirse admin panelinden admin_add_credits ile verilir.
--
-- Gövde 20260915120000 ile BİREBİR aynı; değişen tek şey amount.
create or replace function public.tg_workspace_add_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new.id, new.owner_id, 'admin')
  on conflict do nothing;

  insert into public.workspace_activity (workspace_id, actor_id, kind)
  values (new.id, new.owner_id, 'member_joined');

  -- Yalnızca kişisel workspace — ekip alanları 0'dan başlar, yoksa workspace
  -- switcher bedava kredi düğmesi olurdu (20260910120000'in kararı).
  if new.is_personal then
    insert into public.credit_ledger (workspace_id, actor_id, entry_type, amount, reason)
    values (new.id, new.owner_id, 'grant', 3, 'signup_grant');
  end if;

  return new;
end $$;
revoke execute on function public.tg_workspace_add_owner_membership() from public, anon, authenticated;
