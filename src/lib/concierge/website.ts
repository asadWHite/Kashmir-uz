import { createHash } from "node:crypto";
import { language } from "./copy";
import { limit, transaction } from "./server";
import { dispatch } from "./inbox";
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function website(req: Request, kind: "contact" | "lead") {
  const fail = (status: number) => Response.json({ ok: false }, { status });
  if (
    req.headers.get("origin") &&
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return fail(403);
  if (
    !req.headers.get("content-type")?.includes("application/json") ||
    Number(req.headers.get("content-length")) > 30000
  )
    return fail(400);
  try {
    if (
      !(await limit(
        "website" +
          hash(
            req.headers.get("x-vercel-forwarded-for") ||
              req.headers.get("x-real-ip") ||
              "local",
          ),
        12,
      ))
    )
      return fail(429);
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return fail(400);
    const str = (key: string) =>
      typeof b[key] === "string" ? (b[key].trim() as string) : "";
    const name = str("name"),
      message = str("message"),
      interest = str("interest"),
      room = str("room"),
      telegram = str("telegram"),
      lang = language(b.lang);
    let phone = str("phone").replace(/[ ()-]/g, "");
    if (/^\d{9}$/.test(phone)) phone = "+998" + phone;
    if (/^998\d{9}$/.test(phone)) phone = "+" + phone;
    if (
      !name ||
      name.length > 160 ||
      message.length > 4000 ||
      interest.length > 120 ||
      room.length > 120 ||
      [name, message, room, interest].some((x) => x.includes("\0")) ||
      (!message && kind === "contact") ||
      (!phone && !(kind === "lead" && telegram)) ||
      (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) ||
      (telegram && !/^@?[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(telegram))
    )
      return fail(422);
    const fingerprint = hash(
      JSON.stringify([kind, name, phone, telegram, interest, room, message]),
    );
    const key = hash(
      fingerprint +
        ":" +
        (str("nonce").slice(0, 64) || Math.floor(Date.now() / 300000)),
    );
    const id = await transaction(async (c) => {
      await c.query("select pg_advisory_xact_lock(hashtext($1))", [
        fingerprint,
      ]);
      const prior = (
        await c.query("select id from manager_inbox where dedupe=$1", [key])
      ).rows[0];
      if (prior) return null;
      await c.query(
        "select set_config('kashmir.lang',$1,true),set_config('kashmir.dedupe',$2,true)",
        [lang, key],
      );
      const row =
        kind === "contact"
          ? await c.query(
              "insert into contact_messages(name,phone,message) values($1,$2,$3) returning id",
              [name, phone, message],
            )
          : await c.query(
              "insert into leads(name,phone,telegram,interest,room,message,source) values($1,$2,$3,$4,$5,$6,'lead_flow') returning id",
              [
                name,
                phone || null,
                telegram || null,
                interest || null,
                room || null,
                message || null,
              ],
            );
      return row.rows[0].id;
    });
    if (id) dispatch(kind, id);
    return Response.json({ ok: true });
  } catch {
    console.warn("Website submission unavailable");
    return fail(503);
  }
}
