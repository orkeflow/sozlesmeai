# -*- coding: utf-8 -*-
"""
Oturum isteyen sayfalar icerik degil yonlendirme dondurmeli.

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



PROTECTED = [
    "/tr/dashboard",
    "/tr/settings",
    "/tr/archive",
    "/tr/admin",
    "/tr/contracts/new",
    "/en/dashboard",
]


def test_protected_pages_redirect_anonymous_visitor_to_login():
    failures = []
    for path in PROTECTED:
        r = requests.get(BASE + path, allow_redirects=False, timeout=TIMEOUT)
        if r.status_code not in (302, 303, 307, 308):
            failures.append("{} -> HTTP {} (yonlendirme bekleniyordu)".format(path, r.status_code))
            continue
        location = r.headers.get("location", "")
        if "/login" not in location:
            failures.append("{} -> Location {!r}".format(path, location))
    assert not failures, "Korumasiz sayfa(lar): " + "; ".join(failures)


def test_redirect_preserves_the_requested_path():
    """Girisin ardindan kullanici istedigi sayfaya donebilmeli."""
    r = requests.get(BASE + "/tr/dashboard", allow_redirects=False, timeout=TIMEOUT)
    location = r.headers.get("location", "")
    assert "next=" in location, "Location'da next parametresi yok: {!r}".format(location)
    assert "dashboard" in location, "next parametresi hedefi tasimiyor: {!r}".format(location)


def test_admin_page_is_not_reachable_anonymously():
    """Admin paneli oturumsuz ICERIK dondurmemeli."""
    r = requests.get(BASE + "/tr/admin", allow_redirects=False, timeout=TIMEOUT)
    assert r.status_code in (302, 303, 307, 308), "HTTP {} dondu".format(r.status_code)
    text = r.text.lower()
    for marker in ["credit_ledger", "workspace", "llm_usage", "audit"]:
        assert marker not in text, "yonlendirme govdesinde admin verisi: {!r}".format(marker)
