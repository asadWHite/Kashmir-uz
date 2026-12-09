import { pool } from "@/db";
import {
  group,
  managers,
  privateGroup,
  telegram,
  TelegramRejected,
} from "./inbox";
import { limit, transaction } from "./server";
import { manualWindow, render } from "./metrics";

type Message = {
  chat: { id: number; username?: string };
  text?: string;
  sender_chat?: unknown;
  from?: { id: number; is_bot?: boolean };
};
export async function reportCommand(m: Message, update: number) {
  const match = /^\/(today|report|week|month)(?:@(\w+))?$/i.exec(
    m.text?.trim() || "",
  );
  if (!match) return false;
  if (
    match[2] &&
    match[2].toLowerCase() !==
      process.env.NEXT_PUBLIC_CONCIERGE_BOT?.toLowerCase()
  )
    return true;
  const uid = String(m.from?.id);
  if (
    m.sender_chat ||
    m.from?.is_bot ||
    m.chat.username ||
    String(m.chat.id) !== group() ||
    !managers().includes(uid) ||
    !(await limit("stats" + uid, 8))
  )
    return true;
  await privateGroup();
  const member = await telegram("getChatMember", {
    chat_id: group(),
    user_id: m.from?.id,
  });
  if (
    String(member.user?.id) !== uid ||
    !["administrator", "creator"].includes(member.status)
  )
    return true;
  const key = "cmd:" + update;
  const end = new Date();
  const start = manualWindow(match[1].toLowerCase(), end);
  await pool.query(
    "insert into kc_reports(key,from_at,until_at) values($1,$2,$3) on conflict do nothing",
    [key, start, new Date(Math.max(+start + 1, +end))],
  );
  await deliverReport(key);
  return true;
}

export async function scheduled() {
  await transaction(async (c) => {
    // Lock one durable cursor. Calendar arithmetic never restarts at month boundaries.
    await c.query(`with moved as (
      update kc_reporting set next_end=((next_end at time zone 'Asia/Tashkent')+interval '3 days') at time zone 'Asia/Tashkent'
      where next_end<=now() returning next_end - interval '72 hours' as cutoff
    ) insert into kc_reports(key,from_at,until_at)
      select 'auto:'||extract(epoch from cutoff)::bigint,cutoff-interval '72 hours',cutoff
      from moved on conflict do nothing`);
  });
  return deliverReport();
}

export async function deliverReport(key?: string) {
  const {
    rows: [job],
  } = await pool.query(
    `update kc_reports set attempts=attempts+1,due=now()+interval '3 minutes'
    where key=(select key from kc_reports where state='pending' and due<=now()
      and ($1::text is null or key=$1) order by due for update skip locked limit 1)
    returning *`,
    [key ?? null],
  );
  if (!job) return false;
  let sending = false;
  try {
    const body = job.body ?? (await render(job.from_at, job.until_at));
    await privateGroup();
    const claimed = await pool.query(
      "update kc_reports set state='sending',body=$2 where key=$1 and attempts=$3 and state='pending'",
      [job.key, body, job.attempts],
    );
    if (!claimed.rowCount) return false;
    sending = true;
    const result = await telegram("sendMessage", {
      chat_id: group(),
      text: body,
      protect_content: true,
      link_preview_options: { is_disabled: true },
    });
    if (!Number.isSafeInteger(result?.message_id)) throw Error("No receipt");
    await pool.query(
      "update kc_reports set state='sent',message_id=$2,sent_at=now() where key=$1",
      [job.key, result.message_id],
    );
    return true;
  } catch (error) {
    // Telegram has no idempotency token. Hold ambiguous sends for reconciliation.
    const uncertain = sending && !(error instanceof TelegramRejected);
    await pool.query(
      `update kc_reports set state=$2,due=now()+interval '5 minutes'
      where key=$1 and attempts=$3 and state<>'sent'`,
      [job.key, uncertain ? "uncertain" : "pending", job.attempts],
    );
    console.warn(uncertain ? "Report needs receipt check" : "Report deferred");
    return false;
  }
}
