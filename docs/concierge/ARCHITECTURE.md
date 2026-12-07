# Concierge architecture

Audited main at 16e78be. The existing Next.js App Router uses a shared pg Pool and Drizzle catalog reads. The public site exposes curtains, interiors, blinds, contact and location. The protected dashboard has an existing leads form and visitor analytics. The production migration workflow is manual. Neon project Kashmir second contains admin_sessions, admin_users, leads, content_translations, site_settings, catalog and analytics tables.

## Integration

The site adds an optional POST button beside existing contact choices. A random link references a published product snapshot retrieved through existing localized catalog readers. The first private Telegram start claims that link for seven days. The bot sends a web_app button. Its URL carries only the opaque link. Telegram signs the identity and each Mini App data request checks link ownership again.

The same Next.js project hosts the webhook, Mini App and CRM. Direct Bot API calls cover sendMessage and preview webhook setup. The official Telegram web script supplies signed launch data. No worker, polling loop or second backend is needed.

The original leads table lacks a Telegram owner, idempotency key, private media and status history. Separate linked tables in the same database keep that workflow independent. The protected CRM uses the existing signed cookie and additionally requires an active admin_sessions record.

## Counting

A click is a successful redirect issued by the site. Starts count distinct Telegram update IDs, including direct starts. Launches and selections are separate signed events. Submissions count committed request rows. Completed is the current completed state. Conversion is distinct clicked links with a request divided by all clicks. The response metric measures elapsed time to a recorded staff reply, contacted state or appointment, including failed message deliveries. Attribution comes from the clicked page and its UTM fields. These are untrusted reporting labels.
