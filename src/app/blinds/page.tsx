import Blinds from "@/app/components/Blinds";
import Footer from "@/app/components/Footer";
import Navbar from "@/app/components/Navbar";
import { getCachedBlinds } from "@/lib/blind-data";
import { translate } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale/server";

export async function generateMetadata() {
  const locale = await getRequestLocale();
  return { title: translate(locale, "blinds.title"), alternates: { canonical: "/blinds" } };
}

export default async function BlindsPage() {
  const locale = await getRequestLocale();
  const products = await getCachedBlinds(locale);
  return (
    <>
      <Navbar />
      <main className="pt-20 md:pt-28"><Blinds products={products} locale={locale} catalog /></main>
      <Footer />
    </>
  );
}
