import type { Metadata } from "next";
import { COLLECTIONS_SEO, pageMetadata } from "@/lib/seo";
import { getCachedCurtains, getCachedCategories } from "@/lib/data";
import { getRequestLocale } from "@/lib/locale/server";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import BackToTop from "@/app/components/BackToTop";
import CollectionsClient from "./CollectionsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata("/collections", locale, COLLECTIONS_SEO[locale]);
}

export default async function CollectionsPage() {
  const locale = await getRequestLocale();
  const [curtains, categories] = await Promise.all([
    getCachedCurtains(locale),
    getCachedCategories(locale),
  ]);

  return (
    <>
      <Navbar />
      <main className="pt-16 md:pt-20">
        <CollectionsClient curtains={curtains} categories={categories} />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
