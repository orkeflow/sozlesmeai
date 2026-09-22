# -*- coding: utf-8 -*-
"""
POST-only rotalar diger metotlari 405 ile reddetmeli.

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



def test_get_put_delete_are_not_allowed_on_post_only_routes():
    failures = []
    for route in AI_ROUTES:
        url = "{}/api/contracts/{}/{}".format(BASE, CONTRACT_ID, route)
        for method in ["GET", "PUT", "DELETE", "PATCH"]:
            r = requests.request(method, url, timeout=TIMEOUT)
            if r.status_code != 405:
                failures.append("{} {} -> HTTP {}".format(method, route, r.status_code))
    assert not failures, "405 dondurmeyen metot/rota: " + "; ".join(failures)


def test_checkout_rejects_get():
    r = requests.get(BASE + "/api/credits/checkout", timeout=TIMEOUT)
    assert r.status_code == 405, "HTTP {} dondu, 405 bekleniyordu".format(r.status_code)
