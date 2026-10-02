-- Paddle webhook olay kaydı kaldırılıyor (2026-10-02).
--
-- Ödeme sağlayıcısı (Paddle) uygulamadan çıkarıldı: webhook rotası, checkout
-- rotası ve istemci kodu silindi; `paddle_webhook_events` ve onu okuyup yazan iki
-- service_role RPC'si artık hiçbir şey tarafından çağrılmıyor.
--
-- BİLİNÇLİ OLARAK KALANLAR:
--   - contract_payments, pdf_payment_consents ve record_contract_payment /
--     record_contract_refund / record_pdf_consent / mark_pdf_delivered:
--     sağlayıcıdan bağımsız adlarla duruyor, mevcut ödenmiş sözleşmelerin
--     ücretsiz PDF hakkı (PDF rotasındaki 402 kapısı) bu satırlara dayanıyor ve
--     yeni sağlayıcı aynı RPC'leri çağıracak.
--   - `paddle_transaction_id` kolon adı (contract_payments, pdf_payment_consents):
--     yeni sağlayıcı bağlanırken yeniden adlandırılacak; şimdi dokunmak mevcut
--     ödeme kayıtlarının RPC gövdelerini de değiştirmeyi gerektirirdi.
--
-- Önce fonksiyonlar, sonra tablo. security_assertions.sql Assertion 5 ve 9
-- listelerinden bu adlar aynı değişiklikte çıkarıldı.

begin;

drop function if exists public.paddle_webhook_event_seen(text);
drop function if exists public.record_paddle_webhook_event(text, text);
drop table if exists public.paddle_webhook_events;

commit;
