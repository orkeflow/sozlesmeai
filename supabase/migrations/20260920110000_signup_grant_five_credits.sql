-- Kayıt deneme kredisi: 3 → 5 (2026-09-20, tek fiyata geçiş).
--
-- 20260919130000 bunu 10'dan 3'e indirmişti ve gerekçesi doğrudan iki katmanlı
-- fiyata dayanıyordu: "3 kredi, pdf_generate_template'in eşiğine TAM oturuyor".
-- O eşik artık yok. Tek fiyat 5 kredi ve tüm paketler 5'in katı olduğu için 3 kredi
-- HİÇBİR ZAMAN HARCANAMAYAN bir bakiye olarak takılı kalırdı (3 → +5 = 8 → bir
-- sözleşme → 3 → …): kullanıcıya gösterilen ama hiçbir şey almayan bir rakam.
--
-- 5, tam olarak bir sözleşme: yeni hesap ürünü AI dahil uçtan uca yaşar, PDF'ini
-- indirir. 20260919130000'in "hediye dönüşümün YERİNE geçiyor" itirazı duruyor ve
-- bilerek kabul ediliyor — tek fiyatta bedava katmanın maliyeti $9.99 değil $4.99 ve
-- beş AI rotasının yeni hesaba kapalı olması (can_afford eşiği) ürünü denenmez
-- kılıyordu.
--
-- SONUÇ: can_afford('pdf_generate') eşiği 5, yani yeni hesapta TÜM AI rotaları açık.
--
-- ÖNKOŞUL — e-posta doğrulaması AÇIK olmalı (oiwhiabqcfjelawnuivc'de 2026-09-17'de
-- doğrulandı: mailer_autoconfirm: false). Kapalıyken herkes sahibi olmadığı bir adresle
-- kayıt olup kredi basabilir ve credit_ledger append-only — basılan kredi GERİ ALINAMAZ.
--
-- GEÇMİŞE DOKUNMUYOR: backfill YOK, basılmış +3 ve +10 satırları olduğu gibi kalıyor.
-- Gerekirse admin panelinden admin_add_credits ile tamamlanır.
--
-- Gövde 20260919130000 ile BİREBİR aynı; değişen tek şey amount.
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
    values (new.id, new.owner_id, 'grant', 5, 'signup_grant');
  end if;

  return new;
end $$;
revoke execute on function public.tg_workspace_add_owner_membership() from public, anon, authenticated;
