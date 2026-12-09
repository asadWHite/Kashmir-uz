# Concierge business reports

The daily Vercel cron at 15:00 UTC checks a PostgreSQL cursor. Each due window ends at 20:00 Asia/Tashkent. The next cutoff advances three calendar days from the previous cutoff. Half-open intervals avoid gaps across month and year boundaries. Delivery time depends on scheduler precision. On Hobby the daily invocation can occur during the scheduled hour.

## Reading the report

The audience includes distinct verified Telegram IDs with recorded bot interactions or Mini App activity during the window. New customers registered during the window. Earlier accounts count as returning when they visit again. UID tracking begins with migration 0008 and the new application release. Historical starts lacked a user ID. Each visitor counts under one source per window, with a validated website link taking priority over a direct start, followed by unknown origin.

Arizalar counts one manager inbox row per application from migration 0007 onward. Product counts require a linked catalogue product. Website forms without typed service metadata appear under Sayt formasi. The top three products are ranked by linked applications. Status counts reflect current statuses for requests created in the period. The closing rate counts completed service requests. Sales and first human response times require separate evidence.

Bot conversion counts distinct visitors who submitted a linked-user application following a visit within the same window. Website conversion counts visitors with a verified site link and a subsequent website-linked Mini App application. A zero denominator is displayed as a dash. The volume comparison uses the preceding interval of equal length and requires complete inbox coverage. Stored report bodies preserve the delivered snapshot.

## Access and operations

In the existing private manager group, approved Telegram administrators and the owner can use /today, /report, /week and /month. Use /report@KashmirDecor_bot when group command routing requires a bot mention. Today and month start at Tashkent midnight. Report and week cover the trailing 72 and 168 hours.

Both cron handlers require the existing CRON_SECRET bearer credential. The manager retry job also processes pending reports. A Telegram rejection schedules a retry for a subsequent invocation. Network failures after sending have an unknown outcome. Check the private chat for the period before reconciling a row in uncertain or stale sending state. If present, record its Telegram message ID and mark it sent. If confirmed absent, return it to pending with due=now().

## Release

Apply migration 0008 using the existing checksummed migration runner before deploying this branch. It adds nullable fields, defaults, three indexes and two report tables. Index creation can briefly block writes. The runner uses a transaction and a lock timeout. Keep the additive schema on application rollback. Restore the previous deployment and check /api/health, the existing bot start and a private administrator report on release. Use an isolated database and Telegram transport for fixtures.
