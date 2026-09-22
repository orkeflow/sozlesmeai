# -*- coding: utf-8 -*-
"""
Odeme webhook'u imzasiz/sahte imzali cagriyla ASLA kredi yazmamali.

Anonim (oturumsuz) kosar. TestSprite backend testleri bir Lambda'dan
calistigi icin hedef PUBLIC olmak zorunda; bu yuzden production'a bakiyor.
Buradaki her istek KAPIDA reddedilen bir istek: hicbir sey yazmiyor,
saglayici tokeni yakmiyor, kredi mint etmiyor.
"""
import requests

BASE = "https://sozlesmeai.vercel.app"
TIMEOUT = 45

# Gecerli bicimli v4 UUID. Boyle bir sozlesme YOK; amac da bu -- rotanin
# kimlik kapisina kadar gelip orada durdugunu gormek.
CONTRACT_ID = "3f2a1c8e-9b4d-4f6a-8e21-7c5b0d9a1e34"

AI_ROUTES = ["interview", "draft", "review", "suggest", "turn", "pdf"]


def body_for(route):
    """/interview zorunlu alanlar istiyor; digerleri yalnizca locale."""
    if route == "interview":
        return {"answer": "Kira sozlesmesi yapacagim", "locale": "tr", "revision": 0}
    return {"locale": "tr"}



EVENT = {
    "eventType": "checkout.completed",
    "object": {
        "id": "sahte_order_id",
        "product": "sahte_product_id",
        "metadata": {"workspaceId": "3f2a1c8e-9b4d-4f6a-8e21-7c5b0d9a1e34", "credits": 999999},
    },
}


def test_webhook_without_signature_is_not_accepted():
    r = requests.post(BASE + "/api/credits/webhook", json=EVENT, timeout=TIMEOUT)
    assert not (200 <= r.status_code < 300), (
        "Imzasiz webhook HTTP {} ile KABUL edildi -- kredi yazilmis olabilir: {!r}".format(
            r.status_code, r.text[:200]
        )
    )
    # Bugunku dogru davranis: CREEM_* ayarlanmadigi icin rota 503 'unavailable'
    # veriyor ve imza kontrolune hic gelmiyor. Creem yapilandirildiginda bu
    # 400'e donusur; iki deger de "kabul etmedi" demek.
    assert r.status_code in (400, 401, 403, 503), "beklenmeyen HTTP {}: {!r}".format(
        r.status_code, r.text[:200]
    )


def test_webhook_with_forged_signature_is_not_accepted():
    r = requests.post(
        BASE + "/api/credits/webhook",
        json=EVENT,
        headers={"creem-signature": "deadbeefdeadbeefdeadbeefdeadbeef"},
        timeout=TIMEOUT,
    )
    assert not (200 <= r.status_code < 300), (
        "Sahte imzali webhook HTTP {} ile KABUL edildi: {!r}".format(r.status_code, r.text[:200])
    )
    assert r.status_code in (400, 401, 403, 503), "beklenmeyen HTTP {}".format(r.status_code)


def test_webhook_response_does_not_report_a_balance():
    """Basarili bir kredi yazimi bakiye dondurur; reddedilen cagri dondurmemeli."""
    r = requests.post(BASE + "/api/credits/webhook", json=EVENT, timeout=TIMEOUT)
    text = r.text.lower()
    for marker in ["balance", "bakiye", "granted", "999999"]:
        assert marker not in text, "reddedilen webhook govdesinde {!r} var: {!r}".format(
            marker, r.text[:200]
        )
