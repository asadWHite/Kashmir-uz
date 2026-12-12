import { pool } from "@/db";
import { telegram } from "../concierge/inbox";
import { language, type Lang } from "../concierge/copy";
import { limit, origin } from "../concierge/server";
import { referralUrl } from "../concierge/privilege";
import { inviteCopy } from "./copy";
const posterId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const posterMenu = (lang: Lang, id: string, url: string) => ({
  inline_keyboard: [
    [
      {
        text: inviteCopy[lang].share,
        switch_inline_query_chosen_chat: {
          query: "story " + id,
          allow_user_chats: true,
          allow_group_chats: true,
        },
        style: "primary",
      },
    ],
    [{ text: inviteCopy[lang].copy, copy_text: { text: url } }],
    [
      {
        text: inviteCopy[lang].edit,
        web_app: { url: origin() + "/concierge?poster=1&lang=" + lang },
      },
      { text: inviteCopy[lang].back, callback_data: "kp:menu" },
    ],
  ],
});
export async function posterShare(q: {
  id: string;
  data?: string;
  from: { id: number; is_bot?: boolean };
  message?: { chat: { id: number; type: string } };
}) {
  if (!q.data?.startsWith("ki_share:")) return false;
  const id = q.data.slice(9);
  if (
    !posterId.test(id) ||
    q.from.is_bot ||
    q.message?.chat.type !== "private" ||
    q.message.chat.id !== q.from.id
  )
    return true;
  await telegram("answerCallbackQuery", { callback_query_id: q.id }).catch(
    () => false,
  );
  if (!(await limit("poster-share:" + q.from.id, 20))) return true;
  const {
    rows: [p],
  } = await pool.query(
    `insert into ki_share_clicks(callback_id,poster) select $1,id from ki_posters where id=$2 and uid=$3 and file_id is not null on conflict do nothing returning (select lang from ki_posters where id=$2) lang`,
    [q.id, id, q.from.id],
  );
  if (p) {
    const t = inviteCopy[language(p.lang)];
    await telegram("sendMessage", {
      chat_id: q.from.id,
      text: t.choose,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: t.picker,
              switch_inline_query_chosen_chat: {
                query: "poster " + id,
                allow_user_chats: true,
                allow_group_chats: true,
              },
            },
          ],
        ],
      },
    });
  }
  return true;
}
export async function posterInline(q: {
  id: string;
  query: string;
  offset?: string;
  from: { id: number; is_bot?: boolean };
}) {
  // Existing poster messages already record their legacy callback before opening the picker.
  const direct = q.query.startsWith("story ");
  if (!direct && !q.query.startsWith("poster ")) return false;
  const id = q.query.slice(direct ? 6 : 7),
    results = [];
  if (
    !q.from.is_bot &&
    !q.offset &&
    posterId.test(id) &&
    (await limit("poster-inline:" + q.from.id, 40))
  ) {
    const {
      rows: [p],
    } = await pool.query(
      "select p.file_id,p.lang,k.code from ki_posters p join kp_codes k using(uid) where p.id=$1 and p.uid=$2 and p.file_id is not null",
      [id, q.from.id],
    );
    if (p) {
      if (direct) {
        await pool.query(
          "insert into ki_share_clicks(callback_id,poster) values ($1,$2) on conflict do nothing",
          ["inline:" + q.id, id],
        );
      }
      const lang = language(p.lang),
        url = referralUrl(p.code);
      results.push({
        type: "document",
        id,
        title: "Kashmir Decor",
        document_file_id: p.file_id,
        description: inviteCopy[lang].tag,
        caption: inviteCopy[lang].endorse + "\n\n" + url,
        reply_markup: {
          inline_keyboard: [
            [{ text: inviteCopy[lang].tag, url, style: "primary" }],
            [
              {
                text: inviteCopy[lang].create,
                url:
                  "https://t.me/" +
                  process.env.NEXT_PUBLIC_CONCIERGE_BOT +
                  "?start=invite_" +
                  p.code.replaceAll("-", ""),
              },
            ],
          ],
        },
      });
    }
  }
  await telegram("answerInlineQuery", {
    inline_query_id: q.id,
    results,
    is_personal: true,
    cache_time: 0,
  });
  return true;
}
