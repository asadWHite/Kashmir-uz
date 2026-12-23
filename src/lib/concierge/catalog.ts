export type Model = {
  kind: "curtains" | "blinds";
  id: number;
  name: string;
  image: string;
  description?: string | null;
  category?: string | null;
  material?: string | null;
  color?: string | null;
  style?: string | null;
  room?: string | null;
  gallery?: string[];
  // Search hints from the model's own copy, never displayed as product specifications.
  mentions?: {room:string[];style:string[]};
};
export type Filter = Model["kind"] | "saved" | "rooms" | "recent";
export type Pin = { key: string; x: number; y: number };
export type Scene = {
  id: number;
  title: string;
  image: string;
  width?: number;
  height?: number;
  pins: Pin[];
};
export const keyOf = (m: Model) => m.kind + ":" + m.id;
export const pinLimit = 8;
export function readPins(raw?: string): Pin[] {
  if (!raw || raw.length > 2000) return [];
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (p) =>
          p &&
          typeof p.key === "string" &&
          /^(curtains|blinds):[1-9]\d{0,9}$/.test(p.key) &&
          [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100),
      )
      .slice(0, pinLimit)
      .map(({ key, x, y }) => ({ key, x, y }));
  } catch {
    return [];
  }
}
