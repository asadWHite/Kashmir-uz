# Kashmir Privilege

The existing Concierge webhook, manager inbox, public visitor tracker and three-day report share one PostgreSQL database. The public bot username in the production project configuration was verified as `@KashmirDecor_bot`. Paid sale confirmation is a new, explicit staff action after service completion.

## Customer journey

The private welcome keyboard opens an invitation menu. Terms, gifts and personal counts use the customer's saved language. Sharing opens Telegram's chat picker. The customer chooses a chat and selects the article. On every re-share the webhook takes the sender from the authenticated inline query, resolves their own random UUID and answers with a personal, uncached article. The static switch query carries no previous inviter. Native Telegram forwarding preserves the original message and its links. A recipient should use the share button to recommend under their own name.

Only a first-time bot customer can claim a direct invitation. Existing customers and people who already generated their own referral code can invite others. Reopening the bot never replaces an inviter. A valid website campaign follows the product consultation CTA within the same browser tab. An anonymous website form cannot establish a Telegram identity for a gift.

## Staff workflow

1. Use the original private group notification to accept and complete the request.
2. Reply to the completed request with the actual paid amount in whole UZS, for example `/revenue 10000000`. The original notification displays the purchase and the direct inviter’s 3% reward. Correct the amount by replying again before approval.
3. Check both figures and press **To‘langan buyurtmani tasdiqlash**. PostgreSQL freezes the payout, rounded to the nearest whole so‘m. A 10,000,000 UZS payment earns the inviter 300,000 UZS. Each subsequent paid purchase by the same referred customer qualifies when recorded as a separate request. Concurrent confirmations for the same request issue one reward.
4. Pay the inviter through the salon’s usual process, then press **Mukofot to‘landi**. This records the payout. The bot does not move funds or request bank details. Approved and paid amounts appear separately in the inviter’s rewards screen.

Requests created before migration 0010 retain the accessory workflow, including pending claims. For those requests only, record revenue after approval and use `/giftcost` after handover. Previous Telegram advertisements already sent to third parties retain their original text.

The group must be private. Each action verifies the configured group, original message, manager allowlist and Telegram membership. Button changes also require a current inbox version. PostgreSQL locks and a partial unique index enforce one live or handed-over gift per referred buyer even across multiple requests. Migration 0011 scopes this buyer-level index to legacy accessory claims. Cash commission uses the request primary key, logged transitions and version checks. The bot attempts a private notification on approval. Failed notifications stay due for the existing manager retry cron. Telegram may block private delivery until the inviter starts the bot. A timeout after Telegram accepted a message can cause a repeated notification. The gift remains unique in PostgreSQL.

## Migration and reporting

`0009_privilege` creates codes, first-time referral bindings, per-request claims, history with actor and timestamp, and deduplicated activity. An insert trigger attaches new Concierge requests from either the bot or the Mini App to a pre-existing referral. No historical customer, payment, visit, gift or attribution is backfilled. Apply before deploying the new code. Trigger creation briefly locks the request table. Schedule migration during low traffic.

Migration `0010_referral_commission` marks existing claims as legacy and defaults new requests to commission. A database constraint checks confirmed commission amounts against the actual payment. The report separates cash payouts and legacy accessory costs.

The business report uses the existing Tashkent schedule and its reporting window. It counts new codes, distinct Telegram inline query IDs, new referred users, tracked website sessions (one per session), requests, sale approval events and handovers. Conversion divides distinct referred entrants who requested within the period by entrants during the same period. A query is a sharing attempt. Opening the chooser without an inline query, message delivery and readership are unobservable. Financials sum staff-entered amounts for approval or handover events. If any relevant amount is missing the report marks the total incomplete. Reports already sent are snapshots.

## Release and rollback

1. Confirm the 3% terms and release timing with the salon.
2. In BotFather use `/setinline`, select the existing bot and enter a short placeholder. Token rotation is unnecessary for enabling inline mode. Use a current secret from the server environment.
3. On the reviewed revision run the existing migration workflow and schema verification after production approval. Deploy the reviewed revision. Keep the existing Telegram webhook pointed at production.
4. With production server environment loaded run `node scripts/activate-concierge.mjs --enable-inline-webhook` to add inline updates while retaining pending messages. Then run `node scripts/activate-concierge.mjs --check-inline`. It verifies identity, inline support and the webhook filter. The check is read-only.
5. Test the private picker on two Telegram accounts. A can inspect the consultation link after sharing, and B can do the same after re-sharing. Use an isolated database for test orders. Verify analytics through the existing authorized group commands.
6. If the commission release needs rollback, suspend new reward approvals until the application can read both policies. Preserve all approved rewards and their recorded amounts.

## Verification scope

`CHROMIUM_PATH=/path/to/chromium bash tests/concierge-local.sh` builds the application, applies migrations twice to disposable PostgreSQL (PGlite), starts the compiled application, and exercises mobile Chromium, the signed webhook, manager callbacks and reports. Telegram is a local transport double throughout. The added referral test inspects the actual emitted Bot API payloads. It exercises the chain, localized sharing, attribution deduplication, paid-sale checks, cancellation and gift handling. Actual iOS/Android Telegram chat selection, salon fulfillment and production webhook settings require live verification.

The reviewed migration was also applied to a temporary Neon branch cloned from the existing project. The request trigger, conditional gift uniqueness index and absence of backfilled claims were verified there. The temporary branch was discarded. Production migration history stayed at 0008.

## Kashmir Invite

The private invitation menu opens the existing Mini App at `/concierge?poster=1`. The user can edit the suggested Telegram name, choose a poster language and confirm. The signed POST to `/api/concierge/poster` accepts up to 60 name characters and permits five attempts per minute. It uses the existing kp_codes referral identity. The PNG is sent as a Telegram document to retain full resolution. The user adds their own link sticker when publishing a Story.

Migration 0012 adds ki_posters and ki_share_clicks. A unique digest per owner, name, template version and language allows cached delivery via Telegram file ID. Bump the template version on artwork changes. Failed renders leave the personal link available. Each distinct delivered design counts once. Template v2 uses a single static illustrated room background, the existing wordmark and local font outlines. The live preview shares the PNG layout and keeps edits local until submit. No new database migration is needed for v2.

The owner’s share button opens Telegram’s chat picker directly. New posters record authorized inline queries keyed by Telegram query ID. Legacy posters count the original callback only. The combined metric measures sharing attempts. It cannot prove a message was sent or a Story was published. The consultation button uses the canonical p_ link. The second button opens the invitation menu with the same code under invite_ and maps it back to p_ for the existing first-start rules. Referral sales cover all referral sources. Telegram client delivery and manual Story publication require device checks.

Run tests/concierge-local.sh against the disposable local database. Apply 0012 before release. To roll back, restore the previous application revision and retain the additive tables.
