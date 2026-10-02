-- profiles: UPDATE yalnızca kullanıcının kendi alanlarında (2026-10-02).
--
-- 20260907120300 `authenticated`a profiles üzerinde TABLO düzeyinde UPDATE verdi;
-- politika (`profiles_update_self`) yalnızca satırı kısıtlıyor, kolonu değil.
-- 20260913180000 yalnızca INSERT/DELETE/TRUNCATE'i geri aldı. Sonuç: giriş
-- yapmış herkes PostgREST'e doğrudan kendi `profiles.email` değerini yazabiliyordu.
-- O kolon paylaşım e-postasında gönderen kimliği / reply_to olarak
-- (`sendShareEmailAction`), ödeme e-postasında alıcı olarak (Paddle webhook'u)
-- ve admin listelerinde okunuyor — yani sahte bir gönderen kimliğiyle
-- destek@sozlesmeai.com adresinden e-posta attırmanın yoluydu.
--
-- Uygulamanın profiles'a yazdığı tek yer `locale` (src/lib/locale-preference.ts).
-- `full_name` kullanıcının kendi görünen adı: şimdilik hiçbir ekran yazmıyor ama
-- kayıtta zaten serbestçe giriliyor, kilitlemek bir şey kazandırmaz.
-- `id`, `email`, `created_at`, `updated_at` artık istemciden yazılamaz:
-- `updated_at` BEFORE UPDATE tetikleyicisiyle (tg_touch_updated_at) güncelleniyor,
-- yani kolon yetkisi gerektirmez; `handle_new_user` SECURITY DEFINER olduğu için
-- grant'e ihtiyaç duymadan satırı oluşturuyor.
--
-- E-posta değişikliği ileride gerekirse auth tarafından (Supabase) başlatılmalı
-- ve profile SECURITY DEFINER bir tetikleyici/RPC ile yansıtılmalı; bu grant'e
-- `email` eklenmemeli. security_assertions.sql Assertion 11 bunu denetler.

begin;

revoke update on public.profiles from authenticated;
grant  update (full_name, locale) on public.profiles to authenticated;

commit;
