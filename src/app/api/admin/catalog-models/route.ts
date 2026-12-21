import { getSession } from "@/lib/auth";
import { collection } from "@/lib/concierge/collection";
import { keyOf } from "@/lib/concierge/catalog";

export async function GET() {
  if (!(await getSession())) return new Response(null, { status: 401 });
  const models = (await collection("ru")).map((m) => ({
    key: keyOf(m),
    name: m.name,
    image: m.image,
  }));
  return Response.json(
    { ok: true, models },
    { headers: { "Cache-Control": "private,no-store" } },
  );
}
