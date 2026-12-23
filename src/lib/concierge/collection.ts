import { getCachedCurtains, getCachedInteriors } from "@/lib/data";
import { getCachedBlinds } from "@/lib/blind-data";
import { loadTranslationExtras } from "@/lib/translations";
import type { Lang } from "./copy";
import { readPins, type Model, type Scene } from "./catalog";

const keywords = {
  uz: {
    room: ["Mehmonxona", "Yotoqxona", "Oshxona", "Ofis"],
    style: ["Klassik", "Zamonaviy", "Minimalizm"],
  },
  ru: {
    room: ["Гостиная", "Спальня", "Кухня", "Офис"],
    style: ["Классика", "Современный", "Минимализм"],
  },
  en: {
    room: ["Living room", "Bedroom", "Kitchen", "Office"],
    style: ["Classic", "Modern", "Minimalism"],
  },
};

function mentions(
  lang: Lang,
  model: { name: string; description?: string | null },
) {
  const text = (model.name + " " + (model.description ?? "")).toLowerCase();
  // Match whole words and inflected forms. Explicit admin tags take precedence.
  const match = (terms: RegExp[]) => terms.map((re) => re.test(text));
  const rooms = match([
    /(?:^|[^\p{L}])(?:mehmonxona|гостин(?:ая|ой|ую|ых)|living room)/u,
    /(?:^|[^\p{L}])(?:yotoqxona|спальн|bedroom)/u,
    /(?:^|[^\p{L}])(?:oshxona|кухн|kitchen)/u,
    /(?:^|[^\p{L}])(?:ofis|офис|office)/u,
  ]);
  const styles = match([
    /(?:^|[^\p{L}])(?:klassik|классич|классик|classic)/u,
    /(?:^|[^\p{L}])(?:zamonaviy|современн|modern)/u,
    /(?:^|[^\p{L}])(?:minimalis|minimaliz|минимализ|минималис)/u,
  ]);
  return {
    room: keywords[lang].room.filter((_, i) => rooms[i]),
    style: keywords[lang].style.filter((_, i) => styles[i]),
  };
}

export async function collection(lang: Lang): Promise<Model[]> {
  const [curtains, blinds] = await Promise.all([
    getCachedCurtains(lang),
    getCachedBlinds(lang),
  ]);
  return [
    ...curtains
      .filter((c) => c.imageUrl)
      .map((c) => ({
        kind: "curtains" as const,
        id: c.id,
        name: c.name,
        image: c.imageUrl!,
        mentions: mentions(lang, c),
        description: c.description,
        category: c.category,
        material: c.material,
        color: c.color,
        room: c.room,
        style: c.style,
        gallery: c.hasGallery === false ? [] : undefined,
        href: "/curtains/" + encodeURIComponent(c.slug),
      })),
    ...blinds.map((b) => ({
      kind: "blinds" as const,
      id: b.id,
      name: b.name,
      image: b.main.url,
      mentions: mentions(lang, b),
      description: b.description,
      category: b.category,
      material: b.material,
      color: b.color,
      room: b.room,
      style: b.style,
      gallery: b.gallery.map((p) => p.url),
      href: "/blinds/" + b.id,
    })),
  ];
}

export async function scenes(lang: Lang): Promise<Scene[]> {
  const rooms = (await getCachedInteriors(lang)).filter((r) => r.imageUrl);
  const extras = await loadTranslationExtras(
    "interior",
    rooms.map((r) => r.id),
  );
  // Pin coordinates belong to the photo and are shared by all interface languages.
  return rooms.map((r) => ({
    id: r.id,
    title: r.title,
    image: r.imageUrl!,
    width: r.imageWidth ?? undefined,
    height: r.imageHeight ?? undefined,
    pins: readPins(extras.get(r.id)?.uz?.catalogPins),
  }));
}
