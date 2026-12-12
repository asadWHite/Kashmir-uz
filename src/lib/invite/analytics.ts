import { pool } from "@/db";
export async function inviteMetrics(from: string | Date, to: string | Date) {
  const {
    rows: [row],
  } = await pool.query(
    `select
 (select count(*)::int from ki_posters where generated_at >= $1 and generated_at < $2) posters,
 (select count(distinct uid)::int from ki_posters where generated_at >= $1 and generated_at < $2) creators,
 (select count(*)::int from ki_share_clicks where created >= $1 and created < $2) clicks,
 (select count(*)::int from kp_referrals where created >= $1 and created < $2) referrals,
 count(*)::int sales,
 case when count(*)=count(c.revenue_uzs) then coalesce(sum(c.revenue_uzs),0) end revenue,
 coalesce(sum(c.payout_uzs),0) rewards
 from kp_history h join kp_claims c using(request)
 where h.state='approved' and h.created >= $1 and h.created < $2`,
    [from, to],
  );
  return row;
}
