import { createHash } from "node:crypto";
import qrcode from "qrcode-generator";
import {
  referralOwner,
  referralUrl,
  privilegeStats,
  formatMoney,
  states,
} from "./privilege";
import { transaction } from "./server";
import type { Lang } from "./copy";

// Draw modules locally, with a four-module quiet zone. Only the public deep link is encoded.
function matrix(url: string) {
  const code = qrcode(0, "M");
  code.addData(url, "Byte");
  code.make();
  const n = code.getModuleCount();
  let path = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (code.isDark(y, x)) path += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
  return { size: n + 8, path };
}
export async function pass(uid: string, lang: Lang) {
  const [owner, s] = await Promise.all([
    transaction((c) => referralOwner(c, Number(uid), lang)),
    privilegeStats(Number(uid)),
  ]);
  const link = referralUrl(owner.code);
  // Non-sequential display ID derived from the unique random invitation identity.
  const id =
    "KD-" +
    createHash("sha256")
      .update("pass:" + owner.code)
      .digest("base64url")
      .slice(0, 16);
  return {
    id,
    link,
    qr: matrix(link),
    friends: s.friends,
    requests: s.requests,
    orders: Number(s.approved) + Number(s.given),
    available: formatMoney(s.available, lang),
    paid: formatMoney(s.paid, lang),
    legacy: Number(s.legacy),
    states: states.map((k) => s[k]),
  };
}
export type PassData = Awaited<ReturnType<typeof pass>>;
