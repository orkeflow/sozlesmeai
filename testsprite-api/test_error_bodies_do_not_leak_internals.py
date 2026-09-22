# -*- coding: utf-8 -*-
"""
Hata govdeleri yalnizca kod tasimali; ic ayrinti ve sir sizdirmamali.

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



ALLOWED_ERROR_CODES = {
    "unauthorized", "forbidden", "not_found", "invalid_input", "invalid_body",
    "unavailable", "generic", "insufficient_credits", "limit_reached",
    "stale_state", "state_unreadable", "not_ready", "no_draft",
}

# Sizmasi kabul edilemez olanlar. Supabase ANON anahtari bilerek disarida:
# o yayinlanmak uzere tasarlanmis ve istemci paketinde bulunmasi normal.
FORBIDDEN_MARKERS = [
    "service_role", "supabase_service_role_key", "sk-ant-", "anthropic_api_key",
    "creem_api_key", "postgres://", "pooler.supabase.com",
    "traceback", "at async", "node_modules", "sqlstate", "pg_catalog",
]


def collect_error_responses():
    out = []
    out.append(requests.post(
        "{}/api/contracts/{}/draft".format(BASE, CONTRACT_ID), json={"locale": "tr"}, timeout=TIMEOUT))
    out.append(requests.post(
        "{}/api/contracts/not-a-uuid/draft".format(BASE), json={"locale": "tr"}, timeout=TIMEOUT))
    out.append(requests.post(
        "{}/api/contracts/{}/draft".format(BASE, CONTRACT_ID), data="{nope",
        headers={"Content-Type": "application/json"}, timeout=TIMEOUT))
    out.append(requests.post(BASE + "/api/credits/checkout", json={}, timeout=TIMEOUT))
    out.append(requests.post(BASE + "/api/credits/webhook", json={"eventType": "x"}, timeout=TIMEOUT))
    return out


def test_error_bodies_are_a_single_known_code():
    failures = []
    for r in collect_error_responses():
        try:
            payload = r.json()
        except ValueError:
            failures.append("JSON olmayan hata govdesi: {!r}".format(r.text[:160]))
            continue
        if list(payload.keys()) != ["error"]:
            failures.append("beklenmeyen alanlar {}: {!r}".format(list(payload.keys()), payload))
            continue
        if payload["error"] not in ALLOWED_ERROR_CODES:
            failures.append("bilinmeyen hata kodu {!r}".format(payload["error"]))
    assert not failures, "Hata govdesi sozlesmesi bozuk: " + "; ".join(failures)


def test_error_bodies_contain_no_secrets_or_stack_traces():
    failures = []
    for r in collect_error_responses():
        text = r.text.lower()
        for marker in FORBIDDEN_MARKERS:
            if marker in text:
                failures.append("{!r} govdede: {!r}".format(marker, r.text[:160]))
    assert not failures, "Hata govdesinde sizinti: " + "; ".join(failures)


def test_public_pages_contain_no_server_secrets():
    """Anonim sayfalar sunucu sirri tasimamali."""
    failures = []
    for path in ["/tr", "/en", "/tr/login"]:
        r = requests.get(BASE + path, timeout=TIMEOUT)
        text = r.text.lower()
        for marker in FORBIDDEN_MARKERS:
            if marker in text:
                failures.append("{} sayfasinda {!r}".format(path, marker))
    assert not failures, "Public sayfada sunucu sirri: " + "; ".join(failures)
