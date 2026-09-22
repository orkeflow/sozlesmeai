# -*- coding: utf-8 -*-
"""
Gecersiz istek govdesi ayri ve kararli hata kodlari dondurmeli.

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



def test_malformed_json_returns_invalid_body():
    url = "{}/api/contracts/{}/draft".format(BASE, CONTRACT_ID)
    r = requests.post(url, data="{nope", headers={"Content-Type": "application/json"}, timeout=TIMEOUT)
    assert r.status_code == 400, "HTTP {} dondu".format(r.status_code)
    assert r.json() == {"error": "invalid_body"}, "govde: {!r}".format(r.text[:200])


def test_missing_required_fields_return_invalid_input():
    """/interview `answer` ve `revision` istiyor; yalnizca locale yetmez."""
    url = "{}/api/contracts/{}/interview".format(BASE, CONTRACT_ID)
    r = requests.post(url, json={"locale": "tr"}, timeout=TIMEOUT)
    assert r.status_code == 400, "HTTP {} dondu".format(r.status_code)
    assert r.json() == {"error": "invalid_input"}, "govde: {!r}".format(r.text[:200])


def test_unknown_locale_is_rejected():
    url = "{}/api/contracts/{}/draft".format(BASE, CONTRACT_ID)
    r = requests.post(url, json={"locale": "de"}, timeout=TIMEOUT)
    assert r.status_code == 400, "HTTP {} dondu, desteklenmeyen dil 400 olmaliydi".format(r.status_code)
    assert r.json() == {"error": "invalid_input"}, "govde: {!r}".format(r.text[:200])
