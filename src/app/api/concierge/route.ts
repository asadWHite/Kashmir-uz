import { createHmac, randomUUID } from "node:crypto";
import { keyOf, type Model } from "@/lib/concierge/catalog";
import { getPublishedCurtainGallery } from "@/lib/data";
import { collection, scenes } from "@/lib/concierge/collection";
import { pass } from "@/lib/concierge/pass";
import { customerOrders, ordersReady } from "@/lib/concierge/orders";
import { dispatch } from "@/lib/concierge/inbox";
import { pool } from "@/db";
import { getSettings } from "@/lib/data";
import { language } from "@/lib/concierge/copy";
import { verify, uuid, photo } from "@/lib/concierge/security";
import { transaction, notify, limit } from "@/lib/concierge/server";
const fail = (status: number) => new Response(null, { status });
export async function POST(req: Request) {
  const user = verify(
    req.headers.get("x-telegram-init") || "",
    process.env.TELEGRAM_BOT_TOKEN || "",
  );
  if (!user) return fail(401);
  const { uid } = user;
  if (!(await limit("app" + uid, 45))) return fail(429);
  if (Number(req.headers.get("content-length")) > 3300000) return fail(413);
  const f = await req.formData(),
    value = (k: string) => String(f.get(k) || "").trim(),
    op = value("op");
  const lang = value("lang") ? language(value("lang")) : null;
  const privateHeaders = { "Cache-Control": "private,no-store" };
  async function requestList() {
    const ready = await ordersReady();
    return (await pool.query(
      `select r.id,r.service,r.created,r.status,r.reply,r.appointment,l.product,
        ${ready ? "o.stage" : "null::int"} as order_stage
       from kc_requests r left join kc_links l on l.id=r.link
       ${ready ? "left join kc_orders o on o.request=r.id" : ""}
       where r.uid=$1 order by r.id desc`, [uid],
    )).rows;
  }
  // Passive refreshes never change customer data or log new sessions.
  if (op === "requests")
    return Response.json(await requestList(), { headers: privateHeaders });
  if (op === "orders") {
    try {
      return Response.json(await customerOrders(String(uid)), { headers: privateHeaders });
    } catch {
      return fail(503);
    }
  }
  const customer = (
    await pool.query(
      "insert into kc_customers(uid,lang) values($1,coalesce($2,'uz')) on conflict(uid) do update set lang=coalesce($2,kc_customers.lang) returning lang,name,phone",
      [uid, lang],
    )
  ).rows[0];
  if (op === "pass")
    return Response.json(await pass(uid, customer.lang), {
      headers: privateHeaders,
    });
  if (op === "collection")
    return Response.json(await collection(customer.lang), {
      headers: privateHeaders,
    });
  if (op === "interiors")
    return Response.json(await scenes(customer.lang), {
      headers: privateHeaders,
    });
  if (op === "gallery") {
    const id = Number(value("id"));
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)
      return fail(422);
    const gallery = await getPublishedCurtainGallery(id);
    return gallery
      ? Response.json(gallery, { headers: privateHeaders })
      : fail(404);
  }
  const link = value("link");
  if (link && !uuid(link)) return fail(400);
  const context = link
    ? (
        await pool.query(
          "select id,product,service from kc_links where id=$1 and uid=$2 and created>now()-interval '7 days'",
          [link, uid],
        )
      ).rows[0]
    : null;
  if (link && !context) return fail(403);
  const service = Number(value("service"));
  if (op === "launch" || op === "select")
    await pool.query(
      "insert into kc_events(kind,link,service,uid,entry) values($1,$2,$3,$4,$5)",
      [
        op,
        link || null,
        op === "select" && [0, 1, 2, 3, 4].includes(service) ? service : null,
        uid,
        link ? "site" : "unknown",
      ],
    );
  if (op === "select") return Response.json({});
  if (op === "submit") {
    const name = value("name"),
      phone = value("phone").replace(/[ ()-]/g, ""),
      nonce = value("nonce");
    const coords = value("coordinates");
    if (
      coords &&
      (service !== 1 ||
        !/^-?\d{1,2}\.\d{6},-?\d{1,3}\.\d{6}$/.test(coords) ||
        Math.abs(Number(coords.split(",")[0])) > 90 ||
        Math.abs(Number(coords.split(",")[1])) > 180)
    )
      return fail(422);
    const details = {
      ...(coords ? { map: "https://www.google.com/maps?q=" + coords } : {}),
      address: value("address"),
      day: value("day"),
      time: value("time"),
      notes: value("notes"),
      size: value("size"),
    };
    const date = new Date(details.day + "T00:00:00+05:00");
    if (
      !value("service") ||
      ![0, 1, 2, 3, 4].includes(service) ||
      !uuid(nonce) ||
      !name ||
      name.length > 80 ||
      !/^\+[1-9]\d{7,14}$/.test(phone) ||
      Object.values(details).some((v) => v.length > 800) ||
      (service === 1 &&
        (!details.address ||
          !details.time ||
          !Number.isFinite(+date) ||
          +date + 86400000 < Date.now()))
    )
      return fail(422);
    if (!(await limit("submit" + uid, 5))) return fail(429);
    // Resolve a model against the published catalog, never accept a client-supplied name or image.
    const key = value("model"),
      second = value("second");
    if (second && (!key || second === key)) return fail(422);
    const items = key ? await collection(customer.lang) : [];
    const snapshot = (k: string) => {
      const match = items.find((m) => keyOf(m) === k);
      if (!match) return null;
      const { kind, id, name, image }: Model = match;
      return { kind, id, name, image };
    };
    const first = snapshot(key),
      other = snapshot(second);
    if ((key && !first) || (second && !other)) return fail(422);
    const model = first && (other ? { ...first, second: other } : first);
    const files = f
      .getAll("photos")
      .filter((v): v is File => typeof v !== "string" && v.size > 0);
    if (files.length > 2) return fail(413);
    const photos = await Promise.all(files.map(photo)).catch(() => null);
    if (!photos) return fail(422);
    const result = await transaction(async (c) => {
      const r = (
        await c.query(
          "insert into kc_requests(uid,nonce,link,service,name,phone,details) values($1,$2,$3,$4,$5,$6,$7) on conflict(uid,nonce) do nothing returning id",
          [uid, nonce, link || null, service, name, phone, details],
        )
      ).rows[0];
      if (!r)
        return {
          id: (
            await c.query(
              "select id from kc_requests where uid=$1 and nonce=$2",
              [uid, nonce],
            )
          ).rows[0].id,
        };
      if (model) {
        // The inbox trigger derives acquisition from the original entry link at INSERT.
        // Attach the chosen product after INSERT in the same transaction, without a fake site click.
        const selected = randomUUID();
        await c.query(
          "insert into kc_links(id,uid,product,service,source) values($1,$2,$3,$4,'/concierge/collection')",
          [selected, uid, model, service],
        );
        await c.query("update kc_requests set link=$1 where id=$2", [
          selected,
          r.id,
        ]);
      }
      await c.query("update kc_customers set name=$2,phone=$3 where uid=$1", [
        uid,
        name,
        phone,
      ]);
      for (const data of photos)
        await c.query("insert into kc_photos values(gen_random_uuid(),$1,$2)", [
          r.id,
          data,
        ]);
      const h = await c.query(
        "insert into kc_history(request,status) values($1,0) returning id",
        [r.id],
      );
      return { id: r.id, history: h.rows[0].id };
    });
    if (result.history) dispatch("request", result.id);
    if (result.history) await notify(result.history).catch(() => false);
    return Response.json({ id: result.id });
  }
  const requests = await requestList();
  const { phone, phoneHref, address, workingHours, mapsHref, telegramUrl } =
    await getSettings(customer.lang);
  return Response.json(
    {
      customer,
      first: user.name,
      savedKey: createHmac("sha256", process.env.TELEGRAM_BOT_TOKEN!)
        .update("collection:" + uid)
        .digest("hex")
        .slice(0, 32),
      context,
      requests,
      salon: { phone, phoneHref, address, workingHours, mapsHref, telegramUrl },
    },
    { headers: { "Cache-Control": "private,no-store" } },
  );
}
