import sharp from "sharp";
import { openSync, type Font } from "fontkit";
import path from "node:path";
import { inviteCopy, posterName } from "./copy";
import type { Lang } from "../concierge/copy";

const assets = path.join(process.cwd(), "public/assets");
const fonts = new Map<string, Font[]>();
function family(serif: boolean) {
  const key = serif ? "cormorant" : "inter";
  if (!fonts.has(key))
    fonts.set(
      key,
      ["latin", "cyrillic", "latin-ext", "cyrillic-ext"].map((sub) => {
        const file = serif
          ? `@fontsource/cormorant-garamond/files/cormorant-garamond-${sub}-500-normal.woff`
          : `@fontsource-variable/inter/files/inter-${sub}-wght-normal.woff2`;
        return openSync(path.join(process.cwd(), "node_modules", file)) as Font;
      }),
    );
  return fonts.get(key)!;
}
// Only numeric glyph outlines enter the SVG. Names are never XML markup.
function line(
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  serif = true,
  tracking = 0,
) {
  const faces = family(serif),
    runs: { font: Font; text: string }[] = [];
  for (const char of text) {
    const font =
      faces.find((f) => f.hasGlyphForCodePoint(char.codePointAt(0)!)) ||
      faces[0];
    if (runs.at(-1)?.font === font) runs[runs.length - 1].text += char;
    else runs.push({ font, text: char });
  }
  let pen = 0;
  const parts: string[] = [];
  for (const run of runs) {
    const scale = size / run.font.unitsPerEm,
      { glyphs, positions } = run.font.layout(run.text);
    glyphs.forEach((g, i) => {
      const p = positions[i];
      parts.push(
        `<path transform="translate(${pen + p.xOffset * scale} ${-p.yOffset * scale}) scale(${scale} ${-scale})" d="${g.path.toSVG()}"/>`,
      );
      pen += p.xAdvance * scale + tracking;
    });
  }
  return `<g transform="translate(${x} ${y}) scale(${Math.min(1, width / pen)})">${parts.join("")}</g>`;
}
function nameLines(name: string) {
  const chars = Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name),
    (v) => v.segment,
  );
  if (chars.length < 15) return [name];
  const lines: string[] = [];
  while (chars.length > 18) {
    let cut = chars.slice(0, 18).lastIndexOf(" ");
    if (cut < 7)
      cut = Math.min(
        17,
        Math.ceil(chars.length / Math.ceil(chars.length / 17)),
      );
    lines.push(chars.splice(0, cut).join("").trim());
    if (chars[0] === " ") chars.shift();
  }
  return [...lines, chars.join("")];
}
export async function renderPoster(name: string, lang: Lang) {
  if (!posterName(name)) throw Error("Invalid poster name");
  const t = inviteCopy[lang],
    names = nameLines(name);
  const lines = [
    line("KASHMIR DECOR", 82, 401, 32, 570, true, 5),
    line(t.who, 82, 665, 25, 500, false, 4),
    ...names.map((n, i) => line(n, 76, 817 + i * 91, 124, 603)),
    line(t.endorse, 82, 906 + (names.length - 1) * 91, 39, 580),
    line(t.tag, 82, 1365, 41, 590),
    line(t.products, 83, 1428, 24, 600, false, 1),
    line("kashmirdecor.uz", 83, 1650, 24, 600, false, 1),
  ];
  const [cloth, logo] = await Promise.all([
    sharp(path.join(assets, "curtain-02.jpg"))
      .resize(369, 1920, { fit: "cover", position: "centre" })
      .toBuffer(),
    sharp(path.join(assets, "intro-curtain-mark-transparent.webp"))
      .trim()
      .resize(87, 64, { fit: "inside" })
      .png()
      .toBuffer(),
  ]);
  return sharp({
    create: { width: 1080, height: 1920, channels: 3, background: "#f5f0eb" },
  })
    .composite([
      { input: cloth, left: 711, top: 0 },
      { input: logo, left: 83, top: 265 },
      {
        input: Buffer.from(
          `<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg"><g fill="#1e2023">${lines.join("")}</g></svg>`,
        ),
        left: 0,
        top: 0,
      },
    ])
    .png()
    .toBuffer();
}
