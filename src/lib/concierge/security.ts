import { createHmac, timingSafeEqual } from "node:crypto";
import sharp from "sharp";
export function equal(a: string, b: string) {
  return (
    !!b &&
    Buffer.byteLength(a) === Buffer.byteLength(b) &&
    timingSafeEqual(Buffer.from(a), Buffer.from(b))
  );
}
export function verify(raw: string, token: string, now = Date.now() / 1000) {
  if (!token || !raw || raw.length > 8192) return null;
  const p = new URLSearchParams(raw),
    hash = p.get("hash") || "";
  if (new Set(p.keys()).size !== p.size) return null;
  p.delete("hash");
  p.sort();
  const key = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", key)
    .update([...p].map(([k, v]) => k + "=" + v).join("\n"))
    .digest("hex");
  const age = now - Number(p.get("auth_date"));
  if (
    !equal(hash, expected) ||
    !Number.isFinite(age) ||
    age < -30 ||
    age > 3600
  )
    return null;
  try {
    const u = JSON.parse(p.get("user") || "");
    return Number.isSafeInteger(u.id) && u.id > 0
      ? { uid: String(u.id), name: String(u.first_name || "").slice(0, 80) }
      : null;
  } catch {
    return null;
  }
}
export const uuid = (s: string) =>
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s);
export async function photo(file: File) {
  if (!file.size || file.size > 1500000) throw Error("input");
  const image = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 25000000,
  });
  const m = await image.metadata();
  if (
    !["jpeg", "png", "webp"].includes(m.format) ||
    file.type !== "image/" + m.format ||
    (m.pages || 1) > 1
  )
    throw Error("input");
  return image
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
}
