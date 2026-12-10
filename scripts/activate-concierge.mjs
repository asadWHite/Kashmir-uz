// Explicit one-time operator command. Never run automatically on a normal deployment.
const {
  TELEGRAM_BOT_TOKEN: token,
  TELEGRAM_WEBHOOK_SECRET: secret,
  CONCIERGE_ORIGIN: base,
  NEXT_PUBLIC_CONCIERGE_BOT: username,
  VERCEL_ENV: env,
} = process.env;
const check = (v, msg) => {
  if (!v) throw new Error(msg);
};
async function api(method, body = {}) {
  const r = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(7000),
  }).catch(() => null);
  check(r?.ok, method + " " + (r?.status || "network_error"));
  const d = await r.json();
  check(d.ok, method + " refused");
  return d.result;
}
async function run() {
  check(
    env === "production" &&
      base === "https://kashmirdecor.uz" &&
      secret?.length >= 32 &&
      token &&
      username?.toLowerCase() === "kashmirdecor_bot",
    "config",
  );
  const me = await api("getMe");
  check(me.username?.toLowerCase() === "kashmirdecor_bot", "wrong_bot");
  console.log(
    "KC_CHECK identity verified, profile app " + !!me.has_main_web_app,
  );
  const url = base + "/api/concierge/bot",
    app = base + "/concierge";
  const old = await api("getWebhookInfo");
  if(process.argv[2]==="--check-inline" || process.argv[2]==="--enable-inline-webhook"){
    check(old.url===url,"unexpected webhook");
    check(me.supports_inline_queries,"Enable inline mode in BotFather");
    if(process.argv[2]==="--enable-inline-webhook"){
      await api("setWebhook",{url,secret_token:secret,allowed_updates:[...new Set([...(old.allowed_updates || ["message","callback_query"]),"inline_query"])],drop_pending_updates:false});
    }
    const current=await api("getWebhookInfo");
    check(!current.allowed_updates?.length || current.allowed_updates.includes("inline_query"),"Webhook excludes inline queries");
    console.log("KC_CHECK inline mode and webhook verified");
    return;
  }
  console.log(
    "KC_CHECK previous endpoint " +
      (old.url === url ? "same" : old.url ? "different" : "empty"),
  );
  const probe = await fetch(url, {
    method: "POST",
    redirect: "error",
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": secret,
    },
    body: "{}",
  });
  check(
    probe.status === 200 && (await probe.text()) === "ok",
    "webhook probe failed",
  );
  await api("setWebhook", {
    url,
    secret_token: secret,
    allowed_updates: ["message","callback_query","inline_query"],
    drop_pending_updates: false,
  });
  check((await api("getWebhookInfo")).url === url, "hook mismatch");
  console.log("KC_CHECK webhook verified");
  await api("setChatMenuButton", {
    menu_button: {
      type: "web_app",
      text: "Kashmir Concierge",
      web_app: { url: app },
    },
  });
  check((await api("getChatMenuButton")).web_app?.url === app, "menu mismatch");
  console.log("KC_CHECK menu verified");
  const labels = {
    "": ["Xizmatlar", "Til", "Salon", "Mutaxassis"],
    ru: ["Услуги", "Язык", "Салон", "Специалист"],
    en: ["Services", "Language", "Showroom", "Specialist"],
  };
  labels.uz = labels[""];
  for (const [language_code, names] of Object.entries(labels)) {
    const commands = ["start", "language", "showroom", "contact"].map(
      (command, i) => ({ command, description: names[i] }),
    );
    await api("setMyCommands", { commands, language_code });
  }
  const about = {
    uz: "Kashmir Decor · Maslahat, o‘lchov va salonga tashrif",
    ru: "Kashmir Decor · Консультация, замер и визит в салон",
    en: "Kashmir Decor · Consultations, measurements and showroom visits",
  };
  for (const language_code of ["", "uz", "ru", "en"]) {
    const description = about[language_code || "uz"];
    await api("setMyName", { name: "Kashmir Concierge", language_code });
    await api("setMyShortDescription", {
      short_description: description,
      language_code,
    });
    await api("setMyDescription", { description, language_code });
  }
  check((await api("getMyName")).name === "Kashmir Concierge", "name mismatch");
  const hook = await api("getWebhookInfo");
  console.log(
    "KC_CHECK commands and name verified, pending " + hook.pending_update_count,
  );
}
if (!["--replace-measure","--check-inline","--enable-inline-webhook"].includes(process.argv[2]))
  throw Error("Explicit takeover flag required");
run().catch((e) => {
  console.error(
    "KC_CHECK failed " +
      (/^[a-zA-Z0-9 _]+$/.test(e.message) ? e.message : "api error"),
  );
  process.exitCode = 1;
});
