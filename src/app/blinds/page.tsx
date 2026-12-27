import Blinds from "@/app/components/Blinds";
import Footer from "@/app/components/Footer";
import Navbar from "@/app/components/Navbar";
import { getCachedBlinds } from "@/lib/blind-data";
import { BLINDS_SEO, pageMetadata } from "@/lib/seo";
import { getRequestLocale } from "@/lib/locale/server";

export async function generateMetadata() {
  const locale = await getRequestLocale();
  return pageMetadata("/blinds", locale, BLINDS_SEO[locale]);
}

export default async function BlindsPage() {
  const locale = await getRequestLocale();
  const products = await getCachedBlinds(locale);
  return (
    <>
      <Navbar />
      <main className="pt-16 md:pt-20">
        <Blinds products={products} locale={locale} catalog />
      </main>
      <Footer />
    </>
  );
}
