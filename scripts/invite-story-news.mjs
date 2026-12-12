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
      "Kashmir Invite · Yangi dizayn",
      "Ismingiz yozilgan posterni endi bir bosishda olasiz. Ko‘rinishini oldindan ko‘ring, so‘ng Telegram’da do‘stingizga ulashing. Shaxsiy havolangiz ham birga yuboriladi.",
      "Posterimni ko‘rish",
    ],
    ru: [
      "Kashmir Invite · Новый дизайн",
      "Теперь постер с вашим именем можно получить в одно касание. Посмотрите, как он выглядит, и поделитесь с друзьями в Telegram. Ваша личная ссылка отправится вместе с постером.",
      "Посмотреть мой постер",
    ],
    en: [
      "Kashmir Invite · A new look",
      "Preview your poster with your name on it and get it in one tap. Share it with a friend on Telegram and your personal link goes with it.",
      "Preview my poster",
    ],
  };
  const jobs = await db.query(
    "select c.uid,c.lang,l.bucket from kc_customers c join kc_limits l on l.bucket='invite_story_v2_20261212:'||c.uid where l.hits=0 and l.expires > now() and c.uid > 0",
  );
  for (const j of jobs.rows) {
    const [title, body, label] = copy[j.lang];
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
        text: "<b>" + title + "</b>" + "\n\n" + body,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: label,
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
