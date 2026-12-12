#!/usr/bin/env bash
# From repo root, after npm ci. Disposable PGlite only.
set -eu
export DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5545/postgres DATABASE_POOL_MAX=2 TELEGRAM_BOT_TOKEN=local-dummy TELEGRAM_WEBHOOK_SECRET=local-dummy NEXT_PUBLIC_CONCIERGE_BOT=local_test_bot AUTH_SECRET=only-local-testing-secret-123456789000 ADMIN_EMAIL=admin@example.test ADMIN_PASSWORD='Test-password-long-419!' TEST_BASE_URL=http://localhost:3011
export CONCIERGE_ORIGIN=https://test.invalid
export TELEGRAM_MANAGER_CHAT_ID=-12345 TELEGRAM_MANAGER_IDS=77,88 CRON_SECRET=local-only
export PRIVILEGE_TEST_TRACE="$(mktemp)"
npm run build -- --webpack
if [ -d .next/cache/fetch-cache ]; then mv .next/cache/fetch-cache "$(mktemp -d)/cache"; fi
node tests/concierge-db.mjs & pg=$!
trap 'rm -f "$PRIVILEGE_TEST_TRACE"; kill "$pg" ${app:-} 2>/dev/null || true' EXIT
sleep 4
for x in migrate migrate verify admin-init; do node --import tsx scripts/db-$x.ts; done
node --require ./tests/concierge-telegram.cjs node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3011 & app=$!
sleep 2
node tests/concierge.local.mjs
node tests/manager.local.mjs
node --import tsx tests/reports.local.ts
node --import tsx tests/privilege.local.ts
node --import tsx tests/invite.local.ts
node --import tsx --test tests/database-http.node.ts
