# Release checklist

Preview uses feature/kashmir-concierge and Neon preview-kashmir-concierge in Kashmir second. Its DATABASE_URL, AUTH_SECRET and TELEGRAM_WEBHOOK_SECRET are scoped to that Git branch. Treat cloned data as confidential. Keep access protected and avoid copying production contacts into tests.

Before promotion, verify branch identity, signed Telegram launches, real notifications, permissions, translated content and the full website handoff. Obtain explicit approval for production migration and release. Use a direct connection for npm run db:migrate followed by npm run db:verify. Check all seven kc tables, then deploy with independent production secrets. The public bot name is a build-time variable. Enable website entry points only after validating the bot.

## Rollback

Remove the public bot name and rebuild or restore the previous deployment. Restore the prior webhook configuration through a trusted operator. Keep new data and migration history intact. Older migration verifiers may report an unfamiliar manifest entry. Do not rerun an old migration runner or drop tables. Review pending deliveries before retrying.
