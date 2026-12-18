import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurtainBySlug, getRelatedCurtains } from "@/lib/data";
import { getRequestLocale } from "@/lib/locale/server";
import { pageMetadata } from "@/lib/seo";
import CurtainDetailClient from "./CurtainDetailClient";
import RelatedGrid, { type RelatedItem } from "./RelatedGrid";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import BackToTop from "@/app/components/BackToTop";
import { cache } from "react";

export const dynamic = "force-dynamic";

const getItem = cache(getCurtainBySlug);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const item = await getItem(locale, slug);
  if (!item) notFound();
  return pageMetadata(
    `/curtains/${encodeURIComponent(item.slug)}`, locale,
    { title: item.seoTitle, description: item.seoDescription },
    item.gallery?.[0] ?? item.imageUrl, item.locales,
  );
}

export default async function CurtainDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const curtain = await getItem(locale, slug);
  if (!curtain) notFound();

  // The related grid is derived from the same localized, database-ordered list
  // and rendered for the same language.
  const related = await getRelatedCurtains(locale, curtain.category, curtain.id);

  const relatedItems: RelatedItem[] = related.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    imageUrl: c.imageUrl,
    category: c.category,
  }));

  return (
    <>
      <Navbar />
      <main className="pt-16 md:pt-20">
        <CurtainDetailClient curtain={curtain} />
        <RelatedGrid items={relatedItems} />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
