if (process.env.TELEGRAM_BOT_TOKEN !== "local-dummy")
  throw Error("Local fixtures only");
let reportRejected = false;
let serial = 1000,
  failed = false;
const orig = global.fetch;
global.fetch = async (u, ...a) => {
  if (String(u.url || u).startsWith("https://api.telegram.org/")) {
    const body=a[0]?.body;
    if(body instanceof FormData){
      const file=body.get("document");
      if(!file || file.type!=="image/png" || file.size<1000)return Response.json({ok:false});
      return Response.json({ok:true,result:{document:{file_id:"local-poster-document"}}});
    }
    const payload = JSON.parse(a[0]?.body || (await u.clone().text()));
    const method = String(u.url || u)
      .split("/")
      .pop();
    if(process.env.PRIVILEGE_TEST_TRACE) require("node:fs").appendFileSync(process.env.PRIVILEGE_TEST_TRACE,JSON.stringify({method,payload})+"\n");
    const ok = (result) => Response.json({ ok: true, result });
    if (method === "getChat") return ok({ type: "supergroup", id: -12345 });
    if (method === "getChatMember")
      return ok({
        user: { id: payload.user_id },
        status: payload.user_id === 77 ? "administrator" : "member",
      });
    if (String(payload.chat_id) === "-12345") {
      if (payload.text.includes("TEST UNCERTAIN")) throw Error("No receipt");
      if (!reportRejected && payload.text.includes("TEST REPORT RETRY")) {
        reportRejected = true;
        return Response.json({ ok: false, error_code: 429 }, { status: 429 });
      }
      if (!failed && payload.text.includes("TEST RETRY")) {
        failed = true;
        return Response.json({ ok: false, error_code: 503 }, { status: 503 });
      }
      if (
        !payload.text.includes("KASHMIR DECOR") ||
        payload.text.includes("<unsafe>")
      )
        return Response.json({ ok: false });
      if (method === "editMessageText" && payload.message_id)
        return ok({ message_id: payload.message_id });
      if (method === "sendMessage" && payload.protect_content)
        return ok({ message_id: ++serial });
      return Response.json({ ok: false });
    }
    const launch = payload.reply_markup?.inline_keyboard?.[0]?.[0];
    if (launch?.web_app && !launch.text?.trim()) {
      return Response.json({ ok: false }, { status: 400 });
    }
    return Response.json({ ok: true });
  }
  return orig(u, ...a);
};
