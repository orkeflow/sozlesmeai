# -*- coding: utf-8 -*-
"""
Kredi satin alma baslatma oturumsuz cagrilamamali.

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



def test_checkout_rejects_anonymous_caller():
    r = requests.post(BASE + "/api/credits/checkout", json={}, timeout=TIMEOUT)
    assert r.status_code == 401, "HTTP {} dondu, 401 bekleniyordu: {!r}".format(r.status_code, r.text[:200])
    assert r.json() == {"error": "unauthorized"}, "govde: {!r}".format(r.text[:200])


def test_checkout_does_not_return_a_payment_url_to_anonymous_caller():
    """Oturumsuz cagriya Creem odeme baglantisi donmemeli."""
    r = requests.post(BASE + "/api/credits/checkout", json={"pack": "credits_150"}, timeout=TIMEOUT)
    assert r.status_code == 401, "HTTP {} dondu".format(r.status_code)
    text = r.text.lower()
    assert "checkout_url" not in text, "govdede checkout_url var: {!r}".format(r.text[:200])
    assert "creem.io" not in text, "govdede Creem baglantisi var: {!r}".format(r.text[:200])
