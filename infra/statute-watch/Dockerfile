# Haftalık mevzuat kontrolü (scripts/statute-watch-mail.mjs). Bağlam repo kökü.
# Yalnızca adı yazılan dosyalar girer: uygulama kodu, bağımlılık ve .env yok.
FROM node:24-alpine
WORKDIR /app
COPY scripts/check-statutes.mjs scripts/gmail-send.mjs scripts/statute-watch-mail.mjs scripts/
COPY docs/legal/watchlist.json docs/legal/statute-snapshots.json docs/legal/
USER node
CMD ["node", "scripts/statute-watch-mail.mjs"]
