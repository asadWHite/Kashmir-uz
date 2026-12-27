import type { Metadata } from "next";
import { INTERIORS_SEO, pageMetadata } from "@/lib/seo";
import { getCachedInteriors } from "@/lib/data";
import { getRequestLocale } from "@/lib/locale/server";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import BackToTop from "@/app/components/BackToTop";
import { portfolioOrder } from "./featured";
import InteriorsListClient from "./InteriorsListClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata("/interiors", locale, INTERIORS_SEO[locale]);
}

export default async function InteriorsPage() {
  const locale = await getRequestLocale();
  const interiors = await getCachedInteriors(locale);

  return (
    <>
      <Navbar />
      <main className="pt-16 md:pt-20">
        <InteriorsListClient interiors={portfolioOrder(interiors)} />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
