# -*- coding: utf-8 -*-
"""
Alti YZ/PDF rotasinin hicbiri oturumsuz erisilebilir olmamali.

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



def test_every_ai_route_rejects_anonymous_caller():
    failures = []
    for route in AI_ROUTES:
        url = "{}/api/contracts/{}/{}".format(BASE, CONTRACT_ID, route)
        r = requests.post(url, json=body_for(route), timeout=TIMEOUT)

        if r.status_code != 401:
            failures.append("{} -> HTTP {} (401 bekleniyordu)".format(route, r.status_code))
            continue
        try:
            payload = r.json()
        except ValueError:
            failures.append("{} -> govde JSON degil: {!r}".format(route, r.text[:200]))
            continue
        if payload != {"error": "unauthorized"}:
            failures.append("{} -> govde {!r}".format(route, payload))

    assert not failures, "Oturumsuz erisime kapali olmayan rota(lar): " + "; ".join(failures)


def test_ai_routes_do_not_execute_before_auth():
    """401 govdesi YALNIZCA hata kodu tasimali.

    Bir sozlesme metni, olgu listesi ya da token sayaci sizmasi, isin
    kimlik kontrolunden ONCE yapildigi anlamina gelirdi.
    """
    leaky = []
    for route in AI_ROUTES:
        url = "{}/api/contracts/{}/{}".format(BASE, CONTRACT_ID, route)
        r = requests.post(url, json=body_for(route), timeout=TIMEOUT)
        text = r.text.lower()
        for marker in ["sections", "usage", "input_tokens", "taraflar", "madde", "sozlesme metni"]:
            if marker in text:
                leaky.append("{} govdesinde {!r}".format(route, marker))
    assert not leaky, "401 govdesinde olmamasi gereken icerik: " + "; ".join(leaky)
