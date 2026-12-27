import { CATALOG_CARD_SIZES } from "@/lib/media";
import Link from "@/app/components/StorefrontLink";
import MediaImage from "./MediaImage";
import type { BlindCard } from "@/lib/blind-data";
import { translate, type Locale } from "@/lib/i18n";
import CatalogIntro from "./CatalogIntro";

export default function Blinds({
  products,
  locale,
  catalog = false,
}: {
  products: BlindCard[];
  locale: Locale;
  catalog?: boolean;
}) {
  const t = (key: string) => translate(locale, `blinds.${key}`);

  const Heading = catalog ? "h1" : "h2";

  return (
    <section
      id="blinds"
      aria-labelledby="blinds-title"
      className="q-catalog container-edge pb-24 md:pb-32"
    >
      {catalog ? (
        <CatalogIntro locale={locale} blinds />
      ) : (
        <div className="flex flex-col gap-6 border-t border-line pt-12 md:flex-row md:items-end md:justify-between md:pt-16">
          <div>
            <p className="eyebrow mb-4">{t("eyebrow")}</p>
            <Heading
              id="blinds-title"
              className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ink"
            >
              {catalog ? (
                t("title")
              ) : (
                <Link href="/blinds" className="link-underline">
                  {t("title")}
                </Link>
              )}
            </Heading>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {t("subtitle")}
          </p>
        </div>
      )}
      <div id="catalog" />
      {products.length === 0 ? (
        <p className="mt-10 font-display text-2xl text-muted">{t("empty")}</p>
      ) : (
        <div className="q-products mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 md:gap-y-12 md:mt-14 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-16">
          {products.map(({ id, main, name }) => (
            <article
              key={id}
              className="min-w-0"
              aria-labelledby={`blind-${id}-title`}
            >
              <Link
                href={`/blinds/${id}`}
                aria-labelledby={`blind-${id}-title`}
                className="group block"
              >
                <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-panel">
                  <MediaImage
                    src={main.url}
                    alt={name}
                    recordType="blind"
                    recordId={id}
                    sizes={CATALOG_CARD_SIZES}
                    className="object-cover"
                  />
                </div>
                <h2
                  id={`blind-${id}-title`}
                  className="mt-3 break-words font-display text-base sm:text-xl leading-tight text-ink md:text-3xl"
                >
                  {name}
                </h2>
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
