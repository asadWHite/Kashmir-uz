import { pool } from "@/db";
import { getCachedCurtains, getCachedInteriors } from "@/lib/data";
import { getCachedBlinds } from "@/lib/blind-data";
import { language } from "@/lib/concierge/copy";
import { limit } from "@/lib/concierge/server";
import { createHash, randomUUID } from "node:crypto";
export async function POST(req: Request) {
  const bot = process.env.NEXT_PUBLIC_CONCIERGE_BOT;
  if (
    !bot ||
    !/^\w{5,32}$/.test(bot) ||
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return new Response(null, { status: 403 });
  const ip =
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "local";
  if (
    !(await limit("entry" + createHash("sha256").update(ip).digest("hex"), 20))
  )
    return new Response(null, { status: 429 });
  const f = await req.formData(),
    kind = String(f.get("kind")),
    id = Number(f.get("id")),
    lang = language(f.get("lang"));
  const service = [
    "contact",
    "measurement",
    "interiors",
    "curtains",
    "showroom",
    "blinds",
  ].indexOf(kind);
  if (service < 0) return new Response(null, { status: 400 });
  const item =
    kind === "curtains"
      ? (await getCachedCurtains(lang)).find((x) => x.id === id)
      : kind === "interiors"
        ? (await getCachedInteriors(lang)).find((x) => x.id === id)
        : kind === "blinds"
          ? (await getCachedBlinds(lang)).find((x) => x.id === id)
          : null;
  if (item === undefined) return new Response(null, { status: 404 });
  const product = item
    ? {
        kind,
        id,
        name: "title" in item ? item.title : item.name,
        image: "main" in item ? item.main.url : item.imageUrl,
      }
    : null;
  const key = randomUUID();
  const source = String(f.get("source") || "/")
    .split("?")[0]
    .slice(0, 160);
  const campaign = String(f.get("campaign") || "")
    .replace(/[^\w.:-]/g, "")
    .slice(0, 120);
  await pool.query(
    `with link as (insert into kc_links(id,product,service,source,campaign) values($1,$2,$3,$4,$5) returning id) insert into kc_events(kind,link) select 'click',id from link`,
    [key, product, service === 5 ? 3 : service, source, campaign],
  );
  return Response.redirect("https://t.me/" + bot + "?start=" + key, 303);
}
