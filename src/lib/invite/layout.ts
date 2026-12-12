import { inviteCopy } from "./copy";
import type { Lang } from "../concierge/copy";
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

export type PosterLine = {
  text: string;
  x: number;
  y: number;
  size: number;
  width: number;
  style: "serif" | "italic" | "sans";
  tracking?: number;
  light?: boolean;
};
export function layout(name: string, lang: Lang): PosterLine[] {
  const t = inviteCopy[lang],
    names = nameLines(name);
  const size =
    names.length > 4
      ? 43
      : names.length > 2
        ? 53
        : names.length === 2
          ? 69
          : 84;
  const spacing = size * 1.05;
  const start = (lang === "uz" ? 1510 : 1580) - (names.length - 1) * spacing;
  const headline = lang === "ru" ? 91 : 104;
  return [
    {
      text: "KASHMIR DECOR",
      x: 170,
      y: 290,
      size: 32,
      width: 404,
      style: "serif",
      tracking: 4,
    },
    ...t.title.map((text, i): PosterLine => ({
      text,
      x: 72,
      y: 443 + i * 102,
      size: headline,
      width: 485,
      style: i === 2 ? "italic" : "serif",
    })),
    {
      text: t.who,
      x: 78,
      y: lang === "uz" ? 1577 : start - size - 11,
      size: 27,
      width: 550,
      style: "sans",
      tracking: 4,
      light: true,
    },
    ...names.map((text, i): PosterLine => ({
      text,
      x: 74,
      y: start + i * spacing,
      size,
      width: 910,
      style: "serif",
      light: true,
    })),
    {
      text: "kashmirdecor.uz",
      x: 78,
      y: 1655,
      size: 29,
      width: 650,
      style: "sans",
      tracking: 1,
      light: true,
    },
  ];
}
