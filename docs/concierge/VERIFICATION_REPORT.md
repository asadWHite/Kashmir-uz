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
