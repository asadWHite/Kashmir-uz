import { getCachedCurtains } from "@/lib/data";
import { getCachedBlinds } from "@/lib/blind-data";
import type { Lang } from "./copy";

export type Model = {
  kind: "curtains" | "blinds";
  id: number;
  name: string;
  image: string;
  href: string;
};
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
        href: "/curtains/" + encodeURIComponent(c.slug),
      })),
    ...blinds.map((b) => ({
      kind: "blinds" as const,
      id: b.id,
      name: b.name,
      image: b.main.url,
      href: "/blinds/" + b.id,
    })),
  ];
}
