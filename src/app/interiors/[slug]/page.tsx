import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getInteriorBySlug } from "@/lib/data";
import { getRequestLocale } from "@/lib/locale/server";
import { pageMetadata } from "@/lib/seo";
import InteriorDetailClient from "./InteriorDetailClient";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import BackToTop from "@/app/components/BackToTop";
import { cache } from "react";

export const dynamic = "force-dynamic";

const getItem = cache(getInteriorBySlug);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const item = await getItem(locale, slug);
  if (!item) notFound();
  return pageMetadata(
    `/interiors/${encodeURIComponent(item.slug)}`, locale,
    { title: item.seoTitle, description: item.seoDescription },
    item.imageUrl, item.locales,
  );
}

export default async function InteriorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const interior = await getItem(locale, slug);
  if (!interior) notFound();

  return (
    <>
      <Navbar />
      <main className="pt-16 md:pt-20">
        <InteriorDetailClient
          id={interior.id}
          title={interior.title}
          description={interior.description}
          location={interior.location}
          imageUrl={interior.imageUrl}
          gallery={interior.gallery}
        />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
