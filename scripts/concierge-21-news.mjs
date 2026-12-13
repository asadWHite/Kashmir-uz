import pg from "pg";
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const api = async (method, body) =>
  await (
    await fetch(
      "https://api.telegram.org/bot" +
        process.env.TELEGRAM_BOT_TOKEN +
        "/" +
        method,
      {
        method: "POST",
        redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(9000),
      },
    )
  ).json();
try {
  await db.connect();
  const me = await api("getMe", {});
  if (
    me.result?.username?.toLowerCase() !== "kashmirdecor_bot" ||
    process.env.VERCEL_ENV !== "production"
  )
    throw Error();
  const copy = {
    uz: [
      "Kashmir Concierge · 2.1",
      "Endi Kashmir Pass sizning didingizga moslashadi.",
      "Profilingizda «Sozlamalar → Tashqi ko‘rinish» bo‘limini oching. Ikki yorug‘ va ikki to‘q mavzudan o‘zingizga yoqqanini tanlang.",
      "«Ulashish» orqali ismingiz yozilgan poster yarating. Uni hikoyangizga joylab, shaxsiy havolangizni stiker bilan qo‘shing.",
      "Do‘stingiz botga ilk bor havolangiz orqali kirib, ariza qoldirsa, salon tasdiqlagan har bir xaridi uchun to‘langan summaning 3% ini olasiz.",
      "Kashmir Pass’ni ochish",
      "Shaxsiy poster yaratish",
    ],
    ru: [
      "Kashmir Concierge · 2.1",
      "Теперь Kashmir Pass можно оформить на свой вкус.",
      "В профиле откройте «Настройки → Оформление». Выберите одну из четырёх тем — две светлые и две тёмные.",
      "Нажмите «Поделиться», чтобы создать постер со своим именем. Добавьте его в историю и прикрепите личную ссылку с помощью стикера.",
      "Если друг впервые откроет бот по вашей ссылке и оставит заявку, вы получите 3% от суммы каждой его покупки после подтверждения оплаты салоном.",
      "Открыть Kashmir Pass",
      "Создать личный постер",
    ],
    en: [
      "Kashmir Concierge · 2.1",
      "Make Kashmir Pass your own.",
      "Open Settings → Appearance in your profile to choose from two light and two dark themes.",
      "Tap Share to create a poster with your name. Add it to your story with your personal link in a link sticker.",
      "When a friend first joins the bot through your link and submits a request, you earn 3% of each purchase they make once the showroom confirms payment.",
      "Open Kashmir Pass",
      "Create my poster",
    ],
  };
  const jobs = await db.query(
    "select c.uid,c.lang,l.bucket from kc_customers c join kc_limits l on l.bucket='concierge_21_20261213:'||c.uid where l.hits=0 and l.expires > now() and c.uid > 0",
  );
  for (const j of jobs.rows) {
    const [title, intro, theme, poster, reward, pass, label] = copy[j.lang];
    if (
      !(
        await db.query(
          "update kc_limits set hits=1 where bucket=$1 and hits=0 and expires>now()",
          [j.bucket],
        )
      ).rowCount
    )
      continue;
    try {
      const r = await api("sendMessage", {
        chat_id: j.uid,
        disable_notification: true,
        parse_mode: "HTML",
        text: [
          "<b>" + title + "</b>",
          "<i>" + intro + "</i>",
          theme,
          poster,
          reward,
        ].join("\n\n"),
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: pass,
                style: "primary",
                web_app: { url: "https://kashmirdecor.uz/concierge?tab=pass" },
              },
            ],
            [
              {
                text: label,
                style: "success",
                web_app: {
                  url:
                    "https://kashmirdecor.uz/concierge?poster=1&lang=" + j.lang,
                },
              },
            ],
          ],
        },
      });
      await db.query("update kc_limits set hits=$2 where bucket=$1", [
        j.bucket,
        r.ok && r.result?.message_id ? 2 : r.error_code || 1,
      ]);
    } catch {
      console.log("Receipt uncertain");
    }
    await new Promise((resolve) => setTimeout(resolve, 180));
  }
  console.log("Invite announcement complete");
} catch {
  console.log("Invite announcement interrupted");
  process.exitCode = 1;
} finally {
  await db.end();
}
