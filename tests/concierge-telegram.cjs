if (process.env.TELEGRAM_BOT_TOKEN !== "local-dummy")
  throw Error("Local fixtures only");
const orig = global.fetch;
global.fetch = async (u, ...a) => {
  if (String(u.url || u).startsWith("https://api.telegram.org/")) {
    return Response.json({ ok: true });
  }
  return orig(u, ...a);
};
