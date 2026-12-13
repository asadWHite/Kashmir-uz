import { createHash, randomUUID } from "node:crypto";
import { pool } from "@/db";
import { verify } from "@/lib/concierge/security";
import { language, languages } from "@/lib/concierge/copy";
import { limit, transaction } from "@/lib/concierge/server";
import { telegram } from "@/lib/concierge/inbox";
import { referralOwner, referralUrl } from "@/lib/concierge/privilege";
import { inviteCopy, posterName } from "@/lib/invite/copy";
import { posterMenu } from "@/lib/invite/sharing";
import { renderPoster } from "@/lib/invite/render";
export const maxDuration = 30;
export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN || "",
    user = verify(req.headers.get("x-telegram-init") || "", token);
  if (!user) return new Response(null, { status: 401 });
  if (!(await limit("poster:" + user.uid, 5)))
    return new Response(null, { status: 429 });
  const reader = req.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 1024) {
      await reader.cancel();
      return new Response(null, { status: 413 });
    }
    chunks.push(value);
  }
  let input;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return new Response(null, { status: 400 });
  }
  const name = posterName(input?.name),
    lang = language(input?.lang);
  if (!name || !languages.includes(input?.lang))
    return new Response(null, { status: 422 });
  const owner = await transaction((c) =>
      referralOwner(c, Number(user.uid), lang),
    ),
    link = referralUrl(owner.code);
  const digest = createHash("sha256")
      .update(JSON.stringify(["v2", lang, name]))
      .digest("hex"),
    lease = randomUUID();
  const {
    rows: [row],
  } = await pool.query(
    `insert into ki_posters(uid,digest,lang,lease,lease_until) values($1,$2,$3,$4,now()+interval '45 seconds')
 on conflict(uid,digest) do update set lease=excluded.lease,lease_until=excluded.lease_until
 where ki_posters.lease_until is null or ki_posters.lease_until<now() returning id,file_id`,
    [user.uid, digest, lang, lease],
  );
  if (!row) return Response.json({ link }, { status: 409 });
  try {
    // Count a generated design once across both exports. A download never sends a chat message.
    if (input.download === true) {
      const png = await renderPoster(name, lang);
      await pool.query(
        "update ki_posters set generated_at=coalesce(generated_at,now()),lease=null,lease_until=null where id=$1 and lease=$2",
        [row.id, lease],
      );
      return new Response(new Uint8Array(png), {
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": 'attachment; filename="Kashmir-Invite.png"',
          "Cache-Control": "private, no-store",
        },
      });
    }
    const t = inviteCopy[lang],
      caption = [t.ready, link, t.tip].join("\n\n"),
      reply_markup = posterMenu(lang, row.id, link);
    let fileId = row.file_id;
    if (fileId) {
      await telegram("sendDocument", {
        chat_id: user.uid,
        document: fileId,
        caption,
        reply_markup,
      });
    } else {
      const png = await renderPoster(name, lang),
        f = new FormData();
      f.set(
        "document",
        new Blob([new Uint8Array(png)], { type: "image/png" }),
        "Kashmir-Invite.png",
      );
      f.set("chat_id", user.uid);
      f.set("caption", caption);
      f.set("reply_markup", JSON.stringify(reply_markup));
      const res = await fetch(
        "https://api.telegram.org/bot" + token + "/sendDocument",
        {
          method: "POST",
          body: f,
          redirect: "error",
          signal: AbortSignal.timeout(15000),
        },
      );
      const data = await res.json();
      fileId = data.result?.document?.file_id;
      if (!res.ok || !data.ok || typeof fileId !== "string")
        throw Error("Poster delivery");
    }
    await pool.query(
      "update ki_posters set file_id=$1,generated_at=coalesce(generated_at,now()),lease=null,lease_until=null where id=$2 and lease=$3",
      [fileId, row.id, lease],
    );
    return Response.json({ link });
  } catch {
    await pool.query(
      "update ki_posters set lease=null,lease_until=null where id=$1 and lease=$2",
      [row.id, lease],
    );
    console.warn("Invite poster unavailable");
    return Response.json({ link }, { status: 503 });
  }
}
