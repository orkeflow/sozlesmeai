-- Kayıt deneme kredisi: 1 → 10 (2026-09-15 iki katmanlı fiyatın devamı).
--
-- 20260915110000'den AYRI BİR DOSYA, çünkü bu migration o ikisinin aksine GERİ
-- ALINAMAZ ve bir repo dışı önkoşulu var. Fiyat tarafı onsuz da uygulanabilir.
--
-- 10 kredi = 1 ücretsiz AI sözleşmesi (ya da 3 şablon sözleşmesi). Eski 1 kredi yeni
-- ölçekte HİÇBİR ŞEYE yetmiyor: can_afford kapısı AI yolunda 10, şablon yolunda 3
-- istiyor, yani 1 kredilik bir hesap ürünün hiçbir yerine giremezdi.
--
-- ÖNKOŞUL: Supabase Auth'ta "Confirm email" AÇIK olmalı. Kapalıyken (bugünkü durum:
-- mailer_autoconfirm = true) bu satır "sahip olunmayan her adrese $9.99" demektir ve
-- credit_ledger append-only olduğu için basılan kredi geri alınamaz. Bu iki
-- migration'daki TEK geri alınamaz adım budur.
--
-- Mevcut hesaplara backfill YOK: kayıt hediyesi bir OLAY, geçmişe dönük ikinci bir
-- grant defterde iki kez 'signup_grant' olarak görünürdü. Gerekirse admin panelinden
-- admin_add_credits ile (reason 'admin_adjustment') verilir.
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
    values (new.id, new.owner_id, 'grant', 10, 'signup_grant');
  end if;

  return new;
end $$;
revoke execute on function public.tg_workspace_add_owner_membership() from public, anon, authenticated;

-- NOT: grant_purchased_credits DEĞİŞMİYOR — p_amount aralığı zaten 1..1000, en büyük
-- paket (150) rahat geçiyor. Fonksiyonun içindeki "tek kredilik ürün satılıyor" yorumu
-- artık yanlış, ama uygulanmış bir migration düzenlenmez (proje doktrini); düzeltme
-- CLAUDE.md'de.
