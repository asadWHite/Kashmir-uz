# Manager inbox

## Storage

Migration 0007 adds manager_inbox, manager_actions, three insert/status triggers and an expiring consent window on kc_customers. No old rows are queued. Each new lead references exactly one existing contact_messages, leads or kc_requests row. Customer fields remain in their source table. Source deletion by existing admin controls cascades to the corresponding queue and actions. Deleting a record does not erase an already delivered Telegram message.

The Telegram number is the shared inbox ID. The three admin sections retain their own original IDs. NEW maps to new or 0, IN_PROGRESS to contacted/in_progress or 1–3, COMPLETED to converted or 4, CANCELLED to closed or 5. Existing admin status changes update the queue in the same database transaction. Only Telegram acceptance records a Telegram manager identity. The native CRM retains its own specialist field.

A website submission reuses a nonce and content hash on network retries. Without a nonce the fallback is a five-minute time bucket. Contact requires name, valid phone and message. LeadFlow accepts a phone or Telegram username. The existing LeadFlow component has no current page mount. The private /request command accepts one's own shared phone for ten minutes. The Mini App keeps signed initData and its UID/nonce key.

## Activation

1. Use a staff-only private group with no public username, restrict membership, and give the existing bot the minimum admin rights needed to check members and post. All group members can see personal details. Rotate any previously disclosed bot credential via BotFather and update Vercel securely.
2. After deployment, /id@KashmirDecor_bot in that group reports its chat ID. Managers can use /id in private. Set TELEGRAM_MANAGER_CHAT_ID (negative integer), TELEGRAM_MANAGER_IDS (comma-separated numeric IDs) and a random CRON_SECRET in Vercel production only. Redeploy after changes. Never use live credentials in an untrusted preview.
3. With explicit approval apply 0007 with the migration runner against the verified production branch before deploying. Use the existing authenticated Concierge activation button after deploy to register message and callback_query. Do not use the historical takeover script. Keep the existing webhook secret and validate the webhook URL. Test only with approved, marked test leads.
4. Check a real group notification, simultaneous acceptance, CRM change and cancellation. The contact button returns an alert with available contact information. It does not initiate a phone call. The original notification is edited. A competing click is rejected by message ID, group, membership, allowlist, row lock and version.

## Operations

The durable queue is committed before Telegram I/O. Next after triggers immediate delivery and checks one more due item. A protected Vercel cron invokes GET /api/manager-retry daily at 02:00 UTC, up to 50 jobs or 40 seconds per run. On a quiet site a failed delivery may wait until the next daily run, longer under backlog. Operators can call the same endpoint with the server-side Bearer credential. Monitor with SELECT delivery,count(*),min(created_at) FROM manager_inbox GROUP BY delivery. Missing group configuration leaves notifications pending. A 45-second lease recovers interrupted attempts. The retry delay increases from one minute to one hour. An ambiguous send followed by a crash before persisting message_id may duplicate the initial post. Telegram has no transaction shared with Neon. Delivery failure logs contain no customer details.

Rollback by restoring the previous application release and disabling the cron. Preserve tables and triggers. The previous release's strict health manifest may flag the new migration until the manifest is rolled forward. Reconcile pending items before resuming delivery. Do not delete queue rows or reset the ledger.
