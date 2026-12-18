"use client";
import ConciergeLink from "@/app/components/ConciergeLink";

import MediaImage from "@/app/components/MediaImage";
import { IMAGE_SIZES } from "@/lib/media";

import Link from "@/app/components/StorefrontLink";
import { useSettings, useT } from "@/app/components/I18nProvider";

type Props = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  /** Kept for callers that deep-link; the title is already localized. */
  slug?: string;
  imageUrl: string | null;
  gallery: string[] | null;
};

export default function InteriorDetailClient({
  id,
  title,
  description,
  location,
  imageUrl,
  gallery,
}: Props) {
  const { t } = useT();
  const settings = useSettings();
  const galleryImages = gallery ?? [];
  // Localized on the server; this component only renders.
  const tTitle = title;
  const tLoc = location || t("interiors.location");
  const tDesc = description || "";

  return (
    <article>
      {/* Hero image */}
      <div className="relative h-[60vh] min-h-[420px] w-full overflow-hidden bg-panel md:h-[80vh]">
        {imageUrl ? (
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${tTitle} — open original image`}
            className="absolute inset-0 block"
          >
            <MediaImage
              src={imageUrl}
              alt={tTitle}
              recordType="interior"
              recordId={id}
              sizes={IMAGE_SIZES.hero}
              priority
              className="object-cover object-center"
            />
          </a>
        ) : (
          <div className="absolute inset-0">
            <MediaImage
              src={null}
              alt={tTitle}
              recordType="interior"
              recordId={id}
              sizes={IMAGE_SIZES.hero}
              priority
              className="object-cover object-center"
            />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 py-10 md:px-10 md:py-14">
          <div className="container-edge">
            <p className="text-[0.62rem] uppercase tracking-[0.3em] text-white/70">{tLoc}</p>
            <h1 className="mt-2 font-display text-[clamp(2.2rem,6vw,4.5rem)] leading-[1.02] text-white">{tTitle}</h1>
          </div>
        </div>
      </div>

      {/* Body */}
      <section className="container-edge py-16 md:py-24">
        <Link href="/interiors" className="eyebrow mb-8 inline-block hover:text-ink">
          ← {t("interiors.eyebrow")}
        </Link>

        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-16">
          <div className="md:col-span-2">
            {tDesc && (
              <p className="text-lg leading-relaxed text-muted md:text-xl">{tDesc}</p>
            )}
          </div>
          <div>
            <dl className="divide-y divide-line border-y border-line">
              {location && (
                <div className="flex justify-between py-3 text-sm">
                  <dt className="text-faint">{t("location.eyebrow")}</dt>
                  <dd className="text-ink">{tLoc}</dd>
                </div>
              )}
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <ConciergeLink kind="interiors" id={id} />
              <Link href="/#contact" className="btn btn-solid">{t("detail.contact")}</Link>
              <a href={settings.telegramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Telegram</a>
              <a href={settings.phoneHref} className="btn btn-ghost">{settings.phone}</a>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      {galleryImages.length > 0 && (
        <section className="container-edge pb-16 md:pb-24">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* `relative` establishes the containing block for the absolutely
                positioned `fill` image (see CurtainDetailClient). */}
            {galleryImages.map((g, i) => (
              <a className="zoom-frame relative aspect-[4/5] block overflow-hidden bg-panel" key={i}
                href={g}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${tTitle} image ${i + 2} — open original image`}
              >
                <MediaImage
                  src={g}
                  alt={`${tTitle} ${i + 2}`}
                  recordType="interior"
                  recordId={id}
                  galleryIndex={i}
                  sizes={IMAGE_SIZES.editorial}
                  className="object-cover object-center"
                />
              </a>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
