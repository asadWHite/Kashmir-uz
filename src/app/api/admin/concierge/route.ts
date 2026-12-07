import { admin } from "@/lib/concierge/server";
import { pool } from "@/db";
import { uuid } from "@/lib/concierge/security";
export async function GET(req: Request) {
  if (!(await admin())) return new Response(null, { status: 403 });
  const id = new URL(req.url).searchParams.get("photo") || "";
  const row =
    uuid(id) &&
    (await pool.query("select photo from kc_photos where id=$1", [id])).rows[0];
  return row
    ? new Response(row.photo, {
        headers: {
          "content-type": "image/webp",
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        },
      })
    : new Response(null, { status: 404 });
}
