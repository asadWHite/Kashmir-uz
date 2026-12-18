import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { blindImages, blinds, contentTranslations, curtains, interiors } from "@/db/schema";
import { publicBlindImageUrl } from "@/lib/blinds";
import { CONTENT_CACHE_TAG } from "@/lib/cache";
import { groupTranslations, indexableLocales } from "@/lib/content";
import { LOCALES, type Locale } from "@/lib/i18n";
import { alternateUrls, absoluteUrl } from "@/lib/seo";

// Cache successful snapshots only. A database failure must never replace a
// complete sitemap with a partial list, including during a deployment.
export const dynamic = "force-dynamic";

function storefrontEntries() {
  const entries: MetadataRoute.Sitemap = [];
  function add(path: string, locales: readonly Locale[], image?: string, dates?: Map<string, Date>) {
    const languages = alternateUrls(path, locales);
    for (const locale of locales) {
      entries.push({
        url: languages[locale], alternates: { languages },
        lastModified: dates?.get(locale)?.toISOString(),
        ...(image ? { images: [absoluteUrl(image)] } : {}),
      });
    }
  }

  for (const path of ["/", "/collections", "/blinds", "/interiors", "/gallery"]) {
    add(path, LOCALES);
  }
  return { entries, add };
}

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  const active = (table: typeof curtains | typeof interiors) =>
    db.select({
      id: table.id, slug: table.slug, updatedAt: table.updatedAt,
      // Don't transfer the uploaded bytes to build the image sitemap.
      hasPhoto: sql<boolean>`nullif(trim(${table.imageUrl}), '') is not null`,
      uploaded: sql<boolean>`${table.imageUrl} ilike 'data:image/%'`,
    }).from(table).where(eq(table.isActive, true)).orderBy(asc(table.id));
  const [drapes, rooms, models, translations] = await Promise.all([
    active(curtains), active(interiors),
    db.select({
      id: blinds.id, photo: blindImages.id, updatedAt: blindImages.createdAt,
    }).from(blinds)
      .innerJoin(blindImages, and(eq(blindImages.blindId, blinds.id), eq(blindImages.position, 0)))
      .where(eq(blinds.isPublished, true)).orderBy(asc(blinds.id)),
    db.select({
      entity: contentTranslations.entity, entityId: contentTranslations.entityId,
      locale: contentTranslations.locale, title: contentTranslations.title,
      description: contentTranslations.description, updatedAt: contentTranslations.updatedAt,
    }).from(contentTranslations)
      .where(inArray(contentTranslations.entity, ["curtain", "interior", "blind"])),
  ] as const);

  const { entries, add } = storefrontEntries();
  const byRecord = new Map<string, typeof translations>();
  for (const row of translations) {
    const key = row.entity + row.entityId;
    const rows = byRecord.get(key) ?? [];
    rows.push(row);
    byRecord.set(key, rows);
  }

  function detail(key: string, path: string, updated: Date, photo?: string, illustratedInterior = false) {
    const rows = byRecord.get(key) ?? [];
    const locales = indexableLocales(groupTranslations(rows), { illustratedInterior });
    const dates = new Map(rows.map((row) => [row.locale, row.updatedAt > updated ? row.updatedAt : updated]));
    add(path, locales, photo, dates);
  }

  for (const [kind, rows] of [["curtain", drapes], ["interior", rooms]] as const) {
    for (const row of rows) {
      if (!/^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*$/u.test(row.slug)) continue;
      detail(kind + row.id, `/${kind}s/${encodeURIComponent(row.slug)}`, row.updatedAt,
        row.uploaded ? `/api/media/${kind}s/${row.id}?v=${row.updatedAt.getTime()}` : undefined,
        kind === "interior" && row.hasPhoto);
    }
  }
  for (const row of models) {
    detail("blind" + row.id, `/blinds/${row.id}`, row.updatedAt, publicBlindImageUrl(row.photo));
  }
  return entries;
}

const snapshot = unstable_cache(buildSitemap, ["localized-sitemap-v2"], {
  revalidate: 3600,
  tags: [`${CONTENT_CACHE_TAG}:sitemap`],
});

export default async function sitemap() {
  try {
    return await snapshot();
  } catch (error) {
    // A fresh preview database may not have the catalog tables yet.
    // Keep this fallback outside the cache and never use it in production.
    const cause = error instanceof Error ? error.cause : undefined;
    if (process.env.VERCEL_ENV === "preview" && cause && typeof cause === "object" &&
        "code" in cause && cause.code === "42P01") {
      return storefrontEntries().entries;
    }
    throw error;
  }
}
