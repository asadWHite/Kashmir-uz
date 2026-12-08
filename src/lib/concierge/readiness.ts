import type { Pool, PoolClient } from "pg";

// Test the same read path as CRM, including grants and expected columns.
export async function conciergeReady(db: Pool | PoolClient) {
  try {
    await db.query(`SELECT r.version, c.lang, l.product, p.photo, h.delivery, e.kind, b.hits
      FROM public.kc_requests r, public.kc_customers c, public.kc_links l,
      public.kc_photos p, public.kc_history h, public.kc_events e, public.kc_limits b
      LIMIT 0`);
    return true;
  } catch (error) {
    if (["42P01", "42703", "42501"].includes((error as {code?:string}).code ?? "")) return false;
    throw error;
  }
}
