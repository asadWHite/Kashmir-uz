import { layout, type PosterLine } from "./layout";
import sharp from "sharp";
import { openSync, type Font } from "fontkit";
import path from "node:path";
import { posterName } from "./copy";
import type { Lang } from "../concierge/copy";

const assets = path.join(process.cwd(), "public/assets");
const fonts = new Map<string, Font[]>();
function family(key: PosterLine["style"]) {
  if (!fonts.has(key))
    fonts.set(
      key,
      ["latin", "cyrillic", "latin-ext", "cyrillic-ext"].map((sub) => {
        const file =
          key !== "sans"
            ? `@fontsource/cormorant-garamond/files/cormorant-garamond-${sub}-500-${key === "italic" ? "italic" : "normal"}.woff`
            : `@fontsource-variable/inter/files/inter-${sub}-wght-normal.woff2`;
        return openSync(path.join(process.cwd(), "node_modules", file)) as Font;
      }),
    );
  return fonts.get(key)!;
}
// Only numeric glyph outlines enter the SVG. Names are never XML markup.
function line({
  text,
  x,
  y,
  size,
  width,
  style,
  tracking = 0,
  light,
}: PosterLine) {
  const faces = family(style),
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
  return `<g fill="${light ? "#fffaf4" : "#211c18"}" transform="translate(${x} ${y}) scale(${Math.min(1, width / pen)})">${parts.join("")}</g>`;
}
export async function renderPoster(name: string, lang: Lang) {
  const valid = posterName(name);
  if (!valid) throw Error("Invalid poster name");
  const lines = layout(valid, lang).map(line);
  const logo = await sharp(
    path.join(assets, "intro-curtain-mark-transparent.webp"),
  )
    .resize(74)
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const mark = await sharp({
    create: {
      width: 74,
      height: logo.info.height,
      channels: 3,
      background: "#211c18",
    },
  })
    .joinChannel(logo.data, {
      raw: { width: 74, height: logo.info.height, channels: 1 },
    })
    .png()
    .toBuffer();
  return sharp(path.join(assets, "invite-room.webp"))
    .composite([
      { input: mark, left: 77, top: 262 },
      {
        input: Buffer.from(
          `<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#1b130d" stop-opacity="0"/><stop offset=".42" stop-color="#1b130d" stop-opacity=".42"/><stop offset="1" stop-color="#1b130d" stop-opacity=".65"/></linearGradient></defs>
          <rect y="1050" width="1080" height="870" fill="url(#shade)"/>
          ${lines.join("")}</svg>`,
        ),
        left: 0,
        top: 0,
      },
    ])
    .png()
    .toBuffer();
}
