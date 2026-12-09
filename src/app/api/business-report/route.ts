import { scheduled } from "@/lib/concierge/reports";
import { equal } from "@/lib/concierge/security";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !equal(req.headers.get("authorization") || "", "Bearer " + secret)
  )
    return new Response(null, { status: 403 });
  try {
    return Response.json(
      { sent: await scheduled() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.warn("Report scheduler failed");
    return new Response(null, { status: 503 });
  }
}
