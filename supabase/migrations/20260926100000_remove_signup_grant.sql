-- Kayıt deneme kredisi KALDIRILDI (2026-09-26, PDF'te ödeme).
--
-- 20260920110000 kişisel workspace'e 5 kredi (bir sözleşme) basıyordu. Gerekçesi
-- beş AI rotasının can_afford('pdf_generate') kapısıydı: 5 krediden az bakiyeyle
-- yeni hesap ürünü hiç deneyemiyordu. O kapı artık yok — görüşme, taslak, AI
-- düzenleme, risk kontrolü ve madde önerisi sıfır bakiyeyle çalışıyor, ödeme
-- yalnızca PDF'te Creem üzerinden alınıyor. Deneme artık bedava PDF değil,
-- bedava taslak; hediye kredi bu yüzden gereksiz.
--
-- GEÇMİŞE DOKUNMUYOR: credit_ledger append-only, basılmış +3/+5/+10 satırları
-- olduğu gibi kalıyor ve o bakiyeler hâlâ PDF'te harcanabiliyor.
--
-- Gövde 20260920110000 ile aynı; kredi satırı çıkarıldı.
create or replace function public.tg_workspace_add_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new.id, new.owner_id, 'admin')
  on conflict do nothing;

  insert into public.workspace_activity (workspace_id, actor_id, kind)
  values (new.id, new.owner_id, 'member_joined');

  return new;
end $$;
revoke execute on function public.tg_workspace_add_owner_membership() from public, anon, authenticated;
