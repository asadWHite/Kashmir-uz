import { pool } from "@/db";
import { origin } from "@/lib/concierge/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const captions = {
  uz: `<b>Kashmir Concierge yangilandi</b>

Pardangiz qaysi bosqichda ekanini endi Telegram orqali kuzatishingiz mumkin.

<b>Arizadan buyurtmagacha</b>
Xizmatni tanlab ariza yuboring. Menejer buyurtmani tasdiqlagach, u «Buyurtmalar» bo‘limida paydo bo‘ladi.

<b>6 bosqich, bitta sahifa</b>
Tasdiqlash, o‘lchov, material tayyorlash, tikish, o‘rnatishga tayyorlik va yakunlash. Har bir yangi bosqichda bot sizga xabar beradi. Keyingi qadam kartada alohida ko‘rsatiladi.

<b>Buyurtma tafsilotlari</b>
Umumiy narx, to‘langan summa, qoldiq va o‘rnatish vaqtini ko‘ring. Shu yerdan mutaxassis bilan ham bog‘lanishingiz mumkin.

<b>4 xil ko‘rinish</b>
Sozlamalarda Chinni, Kashemir, Espresso yoki Obsidian mavzusini tanlang. Kartadagi parda rangi ham o‘zgaradi.

Buyurtmangizni kuzating yoki yangi ariza yuboring.`,
  ru: `<b>Что нового в Kashmir Concierge</b>

Теперь вы можете следить за изготовлением штор прямо в Telegram.

<b>От заявки до заказа</b>
Выберите услугу и отправьте заявку. Когда менеджер подтвердит заказ, он появится в разделе «Заказы».

<b>6 этапов на одном экране</b>
Подтверждение, замер, подготовка материалов, пошив, готовность к монтажу и завершение заказа. Бот сообщит о каждом новом этапе, а в карточке вы увидите следующий шаг.

<b>Детали заказа</b>
Здесь можно посмотреть стоимость, внесённую сумму, остаток и время монтажа, а также связаться со специалистом.

<b>4 варианта оформления</b>
В настройках выберите «Фарфор», «Кашемир», «Эспрессо» или «Обсидиан». Цвет ткани на карточке изменится вместе с темой.

Перейдите к заказам или оставьте новую заявку.`,
} as const;

type Language = keyof typeof captions;

function response(status: number) {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

// One database-authorized run for a closed audience. No content, destinations,
// or customer identifiers are accepted from the caller or returned to them.
export async function GET(req: Request) {
  const job = new URL(req.url).searchParams.get("job");
  const base = origin();
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (
    req.method !== "GET" ||
    !job ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(
      job,
    ) ||
    process.env.VERCEL_ENV !== "production" ||
    process.env.VERCEL_PROJECT_ID !== "prj_NfvnjAvNKtDSt0zlcGyO8cYBgXDY" ||
    base !== "https://kashmirdecor.uz" ||
    !token ||
    Date.now() >= Date.parse("2026-12-25T09:00:00Z")
  )
    return response(404);
  const reserved = await pool.query(
    "update kc_notice_dec25.dispatch set claimed=now() where job=$1::uuid and claimed is null and expires>now() returning claimed",
    [job],
  );
  if (!reserved.rowCount) return response(404);
  const send = async (method: string, body: FormData, timeout: number) => {
    const result = await fetch(
      "https://api.telegram.org/bot" + token + "/" + method,
      {
        method: method === "getMe" ? "GET" : "POST",
        body: method === "getMe" ? undefined : body,
        signal: AbortSignal.timeout(timeout),
        redirect: "error",
        cache: "no-store",
      },
    );
    return await result.json();
  };
  try {
    const me = await send("getMe", new FormData(), 5000);
    if (!me.ok || me.result?.username?.toLowerCase() !== "kashmirdecor_bot")
      return response(409);
    const files = await pool.query(
      "select lang,image from kc_notice_dec25.posters",
    );
    const images = new Map<Language, Blob>();
    for (const row of files.rows)
      images.set(
        row.lang,
        new Blob([new Uint8Array(row.image)], { type: "image/jpeg" }),
      );
    if (images.get("uz")?.size !== 212431 || images.get("ru")?.size !== 227397)
      return response(412);
    const batch = await pool.query(
      "select uid,lang from kc_notice_dec25.receipts where state='queued' order by lang,uid",
    );
    if (!batch.rows.length || batch.rows.length > 13) return response(409);
    const stored: Partial<Record<Language, string>> = {};
    const end = Date.now() + 39000;
    for (const row of batch.rows) {
      if (Date.now() > end) break;
      const lang: Language = row.lang;
      const claim = await pool.query(
        "update kc_notice_dec25.receipts set state='sending',updated=now() where uid=$1 and state='queued' returning uid",
        [row.uid],
      );
      if (!claim.rowCount) continue;
      const data = new FormData();
      data.set("chat_id", String(row.uid));
      const file = stored[lang];
      if (file) data.set("photo", file);
      else data.set("photo", images.get(lang)!, "Kashmir-Concierge.jpg");
      data.set("caption", captions[lang]);
      data.set("parse_mode", "HTML");
      data.set(
        "reply_markup",
        JSON.stringify({
          inline_keyboard: [
            [
              {
                text: lang === "ru" ? "Мои заказы" : "Buyurtmalarim",
                web_app: { url: base + "/concierge?tab=requests&view=orders" },
              },
            ],
            [
              {
                text: lang === "ru" ? "Новая заявка" : "Yangi ariza",
                web_app: { url: base + "/concierge?compose=1" },
              },
            ],
          ],
        }),
      );
      let state = "uncertain",
        messageId: number | null = null,
        error: number | null = null;
      try {
        const result = await send("sendPhoto", data, 8500);
        if (
          result.ok &&
          result.result?.chat?.type === "private" &&
          String(result.result.chat.id) === String(row.uid) &&
          result.result.message_id > 0
        ) {
          messageId = result.result.message_id;
          state = "sent";
          const id = result.result.photo?.at(-1)?.file_id;
          if (id) stored[lang] = id;
        } else if (result.ok === false && Number.isInteger(result.error_code)) {
          error = result.error_code;
          state = "rejected";
        }
      } catch {
        // Never resend when receipt is ambiguous.
      }
      await pool.query(
        "update kc_notice_dec25.receipts set state=$1,message_id=$2,error_code=$3,updated=now() where uid=$4 and state='sending'",
        [state, messageId, error, row.uid],
      );
      if (state === "uncertain" || (state === "rejected" && error !== 403))
        break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return response(204);
  } catch {
    return response(503);
  }
}
