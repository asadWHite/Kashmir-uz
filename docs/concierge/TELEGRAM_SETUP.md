# Telegram preview setup

1. Revoke any disclosed credential in BotFather. Use a dedicated preview bot. Save TELEGRAM_BOT_TOKEN as a sensitive branch-scoped Preview variable. Set NEXT_PUBLIC_CONCIERGE_BOT to the exact public username without @ before rebuilding.
2. Set a separate random TELEGRAM_WEBHOOK_SECRET of at least 32 bytes encoded as hex. A branch-specific value was provisioned for this preview. The server uses the Vercel branch URL by default in Preview. CONCIERGE_ORIGIN overrides it with a stable HTTPS origin without a trailing slash.
3. Verify that Telegram can reach the webhook and the Mini App without an interactive deployment login. Keep admin and database protections in place. Do not put bypass secrets in deep links.
4. Sign into /admin/concierge on Preview and use the test bot button. It verifies getMe and getWebhookInfo and refuses a conflicting webhook. It registers message updates without dropping pending messages. Check getWebhookInfo for delivery errors. A successful registration alone does not prove delivery.
5. Send /start, /language, /contact and /showroom privately. Test a product link, then a measurement and a staff reply in both iOS and Android. Never print token-bearing API URLs in logs.

Production webhook registration is separate and requires approval. Set CONCIERGE_ORIGIN to the approved production origin and register /api/concierge/bot with a production-only secret through a trusted server.
