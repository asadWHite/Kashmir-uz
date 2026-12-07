# HTTP contract

| Method and path | Input | Result |
|---|---|---|
| POST /api/concierge/start | Same-origin form with kind, id, lang, source, campaign | 303 to bot start with UUID |
| POST /api/concierge/bot | Telegram JSON message, X-Telegram-Bot-Api-Secret-Token | 200 accepted, 403 invalid secret, 503 send failure |
| POST /api/concierge | FormData and X-Telegram-Init containing raw initData | JSON for verified owner |
| GET /api/admin/concierge?photo=UUID | Active administrator | Private WebP, no-store |
| /admin/concierge | Signed session, live session row | Server-rendered queue and Next server actions |

Client operations are launch, read, select and submit. Optional lang is uz, ru or en. Link is a claimed UUID. Read returns customer, first, context, requests and salon. Selection includes service. Submit requires a stable nonce UUID, name, international phone and service 0–4 (consultation, measurement, designer, quotation, showroom). Measurement also requires address, day and time. Optional fields are size, notes and up to two photos. Response contains id. Retry with the original nonce after ambiguous network errors.

Invalid identity returns 401, wrong link owner 403, too much data 413, invalid details 422 and throttling 429. Status codes 0–5 mean submitted, reviewing, contacted, scheduled, completed and cancelled. Staff update actions use optimistic version checks, row locks and a transaction. Internal notes never enter customer projections or messages.
