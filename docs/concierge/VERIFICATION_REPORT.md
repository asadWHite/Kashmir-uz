# Verification report

Run from a clean checkout after npm ci using bash tests/concierge-local.sh. Supply CHROMIUM_PATH when Playwright's browser is unavailable. The harness binds an ephemeral PGlite database on loopback port 5545 and a production-mode Next server on port 3011. It uses synthetic identities, signed fixture data, a mocked Telegram web script and intercepted Bot API responses. The screenshot fixture uses the existing hero image as a sample blind.

| Scenario | Outcome |
|---|---|
| Next 16 production build with webpack and TypeScript | Passed |
| Targeted ESLint on new Concierge files | Passed |
| Full migration, second run, history and catalog verification | Passed with additional-object warnings |
| Isolated Neon branch | 0006 transaction and ledger entry verified, seven kc tables |
| Published blind → redirect → private start → signed context | Passed, UUID matched, HTTP 200 and decoded photo |
| Invalid signature, stale auth, bad webhook secret, replayed update | Rejected or deduplicated |
| Cross-owner link, history and unauthenticated photo | Access denied or empty own history |
| Measurement validation, spoofed file, real JPEG, same nonce twice | Passed with one attachment and one request |
| Chromium 390 × 844, Uzbek to English, consultation and history | Passed |
| Admin login, private photo, appointment, reply and hidden staff note | Passed |
| Submission and status notifications | Three accepted by local mock only |
| Existing login, cookie, session, admin and public read test | Passed |

The initial screenshot caught a stale catalog cache after replacing the disposable database. The test now moves the old fetch cache aside and asserts the underlying product image ID and browser decoding. Screenshots are [home](home.png), [requests](requests.png) and [CRM](crm.png).

No live Telegram, iOS, Android, end-to-end Vercel transaction, full locale matrix, load test or production release was verified. See KNOWN_LIMITATIONS.md.

## December 8, 2026 · Concierge interface refresh

A fresh webpack production build, TypeScript and targeted ESLint passed. The disposable PGlite run passed migration replay and schema checks with warnings about extra objects. A local Telegram mock rejected empty launch labels and handled both direct and product starts. Chromium covered product context, consultation, history, language changes, the 390 × 844 light layout, the 320 × 640 dark layout and all four destinations without horizontal overflow. CRM appointment confirmation, private note isolation and the existing login/session test passed. This run used simulated Telegram authentication and transport. It did not exercise physical devices or send customer messages.

The new screenshots are linked in [Design system](DESIGN_SYSTEM.md). The test runner writes its screenshots to the temporary directory.

## December 8, 2026 · Full-screen design

The local test now opens all four cover shortcuts, checks each dialog against the service name and closes it. Both test runs passed including product context, consultation, CRM and existing authentication checks. The final build used the isolated fixture runner, which starts the local database after compilation. Static generation logged connection-refused warnings before database startup. TypeScript, the build and targeted ESLint passed. The linked [screenshots](DESIGN_SYSTEM.md) use test data and simulated Telegram. Physical devices and live Telegram delivery were outside this run.

## Unified manager inbox

Local Chromium and the isolated database exercised all three website confirmation languages, duplicate contact POSTs, a Telegram username lead, signed Mini App requests, private bot contact replay, failed delivery and authenticated retry, competing managers, unauthorized user and wrong message, completion, cancellation and CRM synchronization. Telegram HTTP responses were mocked. Existing session and admin tests passed. The local build logs database connection warnings because the fixture starts after compilation. The isolated Neon preview branch accepted migration 0007 with three triggers and no historical leads queued. See [manager operations](MANAGER_INBOX.md) for scheduling and delivery limitations. No real group delivery or physical Telegram device test is claimed.
