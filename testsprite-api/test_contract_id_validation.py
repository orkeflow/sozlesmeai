# -*- coding: utf-8 -*-
"""
Rota parametresi Supabase'e ulasmadan once dogrulanmali.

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



BAD_IDS = [
    ("bicimsiz", "not-a-uuid"),
    ("v4 olmayan", "00000000-0000-0000-0000-000000000001"),
    ("sql benzeri", "1' OR '1'='1"),
    ("yol kacisi", "..%2F..%2Fetc%2Fpasswd"),
]


def test_malformed_contract_id_is_rejected_with_400():
    failures = []
    for label, bad in BAD_IDS:
        url = "{}/api/contracts/{}/draft".format(BASE, bad)
        r = requests.post(url, json={"locale": "tr"}, timeout=TIMEOUT)
        if r.status_code != 400:
            failures.append("{} ({!r}) -> HTTP {}".format(label, bad, r.status_code))
    assert not failures, "400 ile reddedilmeyen kimlik(ler): " + "; ".join(failures)


def test_wellformed_contract_id_reaches_the_auth_gate():
    """Kapi sirasi: once girdi dogrulama, sonra kimlik.

    Bicimi gecerli bir kimlik 400 DEGIL 401 almali -- aksi hali dogrulamanin
    kimlik kontrolunu golgeledigi anlamina gelir ve 401'i olculemez yapardi.
    """
    url = "{}/api/contracts/{}/draft".format(BASE, CONTRACT_ID)
    r = requests.post(url, json={"locale": "tr"}, timeout=TIMEOUT)
    assert r.status_code == 401, "HTTP {} dondu, 401 bekleniyordu: {!r}".format(r.status_code, r.text[:200])
