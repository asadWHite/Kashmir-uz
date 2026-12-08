if (process.env.TELEGRAM_BOT_TOKEN !== "local-dummy")
  throw Error("Local fixtures only");
const orig = global.fetch;
global.fetch = async (u, ...a) => {
  if (String(u.url || u).startsWith("https://api.telegram.org/")) {
    const payload = JSON.parse(a[0]?.body || (await u.clone().text()));
    const launch = payload.reply_markup?.inline_keyboard?.[0]?.[0];
    if (launch?.web_app && !launch.text?.trim()) {
      return Response.json({ ok: false }, { status: 400 });
    }
    return Response.json({ ok: true });
  }
  return orig(u, ...a);
};
