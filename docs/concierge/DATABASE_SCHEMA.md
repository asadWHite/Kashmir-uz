# Database changes

Migration 0006_concierge.sql is allowlisted by SHA-256 after 0005. It creates seven tables and leaves existing rows intact.

| Table | Purpose |
|---|---|
| kc_customers | Telegram bigint key, preferred language, latest name and phone |
| kc_links | Random UUID, campaign, source, requested service, product snapshot and bound owner |
| kc_requests | Owner and link FKs, unique owner plus nonce, service, details, state and version |
| kc_photos | Private WebP bytes by UUID and request FK |
| kc_history | Request and admin FKs, notes, public replies, assignment, appointment, delivery state |
| kc_events | Funnel events with unique Telegram update ID |
| kc_limits | Atomic one-minute counters |

The existing migration runner verifies the ordered manifest and core schema. Its reference catalog treats additional objects as warnings, so verify the seven tables separately. The SQL-only extension is not represented in the generated Drizzle reference. Do not use schema push to reconcile it. Customer writes, photos and initial history commit together. Delivery happens after commit.
