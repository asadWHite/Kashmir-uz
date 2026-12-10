import { deliverGift } from "@/lib/concierge/privilege";
import { deliverReport } from "@/lib/concierge/reports";
import { deliver } from "@/lib/concierge/inbox";
import { equal } from "@/lib/concierge/security";
export const maxDuration = 60;
export async function GET(req: Request) {
  const key = process.env.CRON_SECRET;
  if (!key || !equal(req.headers.get("authorization") || "", "Bearer " + key))
    return new Response(null, { status: 403 });
  const end = Date.now() + 40000;
  for (
    let i = 0;
    i < 5 && Date.now() < end && (await deliverGift().catch(() => false));
    i++
  ) {}
  let count = 0;
  while (count < 50 && Date.now() < end && (await deliver())) count++;
  await deliverReport().catch(() => console.warn("Report retry unavailable"));
  return Response.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
