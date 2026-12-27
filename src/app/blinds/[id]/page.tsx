import { Consult } from "@/app/components/Contact";
import ConciergeLink from "@/app/components/ConciergeLink";
import Link from "@/app/components/StorefrontLink";
import { notFound } from "next/navigation";
import { cache } from "react";
import Footer from "@/app/components/Footer";
import MediaImage from "@/app/components/MediaImage";
import Navbar from "@/app/components/Navbar";
import { getCachedBlinds } from "@/lib/blind-data";
import { translate } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale/server";
import { indexableLocales } from "@/lib/content";
import { loadTranslations } from "@/lib/translations";
import { pageMetadata } from "@/lib/seo";
import BlindReveal from "./BlindReveal";

type Props = { params: Promise<{ id: string }> };

const getModel = cache(async (id: string) => {
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const locale = await getRequestLocale();
  const product = (await getCachedBlinds(locale)).find(
    (item) => String(item.id) === id,
  );
  if (!product) notFound();
  return { product, locale };
});

export async function generateMetadata({ params }: Props) {
  const { product, locale } = await getModel((await params).id);
  const translations = await loadTranslations("blind", [product.id]);
  return pageMetadata(
    `/blinds/${product.id}`,
    locale,
    { title: product.name, description: product.description },
    product.main.url,
    indexableLocales(translations.get(product.id) ?? {}),
  );
}

export default async function BlindPage({ params }: Props) {
  const { product, locale } = await getModel((await params).id);
  return (
    <>
      <Navbar />
      <main className="container-edge pb-20 pt-24 md:pt-32">
        <Link
          href="/blinds"
          className="inline-flex min-h-11 items-center gap-3 text-sm text-muted hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          {translate(locale, "blinds.title")}
        </Link>
        <div className="mt-4 grid items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16">
          <BlindReveal
            key={product.main.url}
            photo={product.main}
            name={product.name}
            id={product.id}
          />
          <div className="lg:pt-8">
            {product.category && (
              <p className="eyebrow mb-4">{product.category}</p>
            )}
            <h1 className="break-words font-display text-[clamp(2.3rem,5vw,4.2rem)] leading-[1.05]">
              {product.name}
            </h1>
            <p className="mt-5 max-w-prose whitespace-pre-line break-words text-muted">
              {product.description}
            </p>
            <ConciergeLink kind="blinds" id={product.id} />
            <Consult>{translate(locale, "detail.contact")}</Consult>
          </div>
        </div>
        {product.gallery.length > 0 && (
          <section
            aria-label={translate(locale, "blinds.gallery")}
            className="mt-12 grid items-start gap-5 sm:grid-cols-2"
          >
            {product.gallery.map((photo, i) => (
              <a
                key={photo.url}
                href={photo.url}
                style={{ aspectRatio: photo.width / photo.height }}
                className="relative block bg-panel"
              >
                <MediaImage
                  src={photo.url}
                  alt={`${product.name} — ${i + 1}`}
                  recordType="blind"
                  recordId={product.id}
                  galleryIndex={i + 1}
                  sizes="(min-width: 640px) 45vw, 90vw"
                  className="object-contain"
                />
              </a>
            ))}
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
