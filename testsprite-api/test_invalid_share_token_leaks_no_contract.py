# -*- coding: utf-8 -*-
"""
Gecersiz paylasim tokeni hicbir sozlesme icerigi sizdirmamali.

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


import re

BAD_TOKENS = [
    "gecersizTokenAbcdefghijklmnop",
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    "zzzzzzzzzzzzzzzzzzzzzzzz",
]


def visible_text(html):
    """<script> bloklarini ATAR.

    Bu sayfa i18n mesaj paketini script payload'i olarak tasiyor; paket
    icinde "TARAFLAR", "Kiraya veren" gibi kelimeler HER ZAMAN gecer.
    Ham HTML'de arama yapmak bu yuzden sahte pozitif uretir -- olculmesi
    gereken sey ziyaretcinin GORDUGU metin.
    """
    body = re.sub(r"(?is)<script.*?</script>", " ", html)
    body = re.sub(r"(?is)<style.*?</style>", " ", body)
    text = re.sub(r"(?s)<[^>]*>", " ", body)
    return re.sub(r"\s+", " ", text).strip()


def test_invalid_token_shows_the_link_is_not_valid():
    r = requests.get(BASE + "/tr/s/" + BAD_TOKENS[0], timeout=TIMEOUT)
    assert r.status_code == 200, "HTTP {} dondu".format(r.status_code)
    text = visible_text(r.text)
    assert "Bağlantı geçerli değil" in text, "gecersizlik mesaji yok. Gorunen: {!r}".format(text[:300])


def test_invalid_tokens_render_no_contract_content():
    failures = []
    for token in BAD_TOKENS:
        r = requests.get(BASE + "/tr/s/" + token, timeout=TIMEOUT)
        text = visible_text(r.text)
        for marker in ["TARAFLAR", "Kiraya Veren", "Kiracı", "MADDE", "İmza", "Sürüm"]:
            if marker.lower() in text.lower():
                failures.append("{!r} icin gorunur metinde {!r}".format(token, marker))
    assert not failures, "Gecersiz token sozlesme icerigi gosterdi: " + "; ".join(failures)


def test_invalid_token_page_stays_small():
    """Gercek bir sozlesme sayfasi uzun olur; ret sayfasi kisa kalmali."""
    r = requests.get(BASE + "/tr/s/" + BAD_TOKENS[0], timeout=TIMEOUT)
    text = visible_text(r.text)
    assert len(text) < 1000, "gorunur metin {} karakter -- icerik sizmis olabilir: {!r}".format(
        len(text), text[:400]
    )
