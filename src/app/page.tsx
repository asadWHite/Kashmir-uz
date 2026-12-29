import type { Metadata } from "next";
import { previewPortfolio } from "./interiors/preview";
import { localePath } from "@/lib/locale/routes";
import { PRODUCTION_SITE_URL } from "@/lib/site";
import { portfolioOrder } from "./interiors/featured";
import Image from "next/image";
import { Suspense } from "react";
import {
  getCachedInteriors,
  getCachedFaq,
  getCachedStatistics,
} from "@/lib/data";
import { getRequestLocale } from "@/lib/locale/server";
import { HOME_SEO, pageMetadata } from "@/lib/seo";
import { translate, type Locale } from "@/lib/i18n";
import { copy } from "./components/editorial";
import { Icon } from "./components/Brand";
import { Consult } from "./components/Contact";
import { MobileContactBar } from "./components/ContactActions";
import Loader from "./components/Loader";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Link from "./components/StorefrontLink";
import MediaImage from "./components/MediaImage";
import Reveal from "./components/Reveal";
import Process from "./components/Process";
import FaqAccordion from "./components/FaqAccordion";
import Footer from "./components/Footer";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata("/", locale, HOME_SEO[locale]);
}

async function Guarantee({ locale }: { locale: Locale }) {
  const stats = await getCachedStatistics(locale);
  if (
    !stats.some((s) =>
      /kafolat|гарантия качества|quality guarantee/i.test(s.label),
    )
  ) {
    return null;
  }
  return <> {copy(locale).guarantee}</>;
}

async function Portfolio({ locale }: { locale: Locale }) {
  const items = portfolioOrder(await getCachedInteriors(locale))
    .filter((it) => it.imageUrl)
    .slice(0, 2);
  const preview = process.env.VERCEL_ENV === "preview" && !items.length;
  const projects = preview ? previewPortfolio(locale) : items;
  if (!projects.length) return null;
  const portfolio = preview
    ? PRODUCTION_SITE_URL + localePath("/interiors", locale)
    : "/interiors";
  return (
    <section id="interiors" className="q-work">
      <div>
        <div>
          <h2>{translate(locale, "nav.interiors")}</h2>
          <p>{copy(locale).experience}</p>
        </div>
        <Link href={portfolio}>
          {copy(locale).all}
          <Icon />
        </Link>
      </div>
      <div>
        {projects.map((item, i) => (
          <Reveal key={item.id} delay={i * 70}>
            <Link
              className="zoom-frame relative"
              href={portfolio + "/" + item.slug}
            >
              <MediaImage
                src={item.imageUrl}
                alt={item.title}
                recordType="interior"
                recordId={item.id}
                sizes={
                  i === 0
                    ? "(max-width: 700px) 90vw, 51vw"
                    : "(max-width: 700px) 90vw, 36vw"
                }
                className="object-cover"
              />
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
async function Faq({ locale }: { locale: Locale }) {
  return <FaqAccordion items={await getCachedFaq(locale)} />;
}

export default async function HomePage() {
  const locale = await getRequestLocale(),
    c = copy(locale),
    t = (key: string) => translate(locale, key);
  return (
    <>
      <Loader />
      <Navbar home />
      <main>
        <Hero />
        <section
          className="q-categories"
          id="collection"
          aria-label={c.categories}
        >
          {[
            [c.curtains, "curtains", "/collections", "/assets/curtain-02.jpg"],
            [
              t("blinds.title"),
              "blinds",
              "/blinds",
              "/assets/quiet/blinds.webp",
            ],
          ].map(([name, id, url, src]) => (
            <Link key={id} href={url} id={id}>
              <div className="zoom-frame relative">
                <Image
                  fill
                  alt=""
                  loading="eager"
                  fetchPriority="low"
                  src={src}
                  sizes={
                    id === "blinds" ? "(max-width: 700px) 165vw, 95vw" : "45vw"
                  }
                  className="object-cover"
                />
              </div>
              <h2>
                {name}
                <Icon />
              </h2>
            </Link>
          ))}
        </section>
        <Suspense fallback={<div className="q-work-placeholder" />}>
          <Portfolio locale={locale} />
        </Suspense>
        <section className="q-story" id="about" aria-label={c.salon}>
          <div className="q-panel">
            <div className="q-still">
              <Image
                alt=""
                src="/assets/quiet/linen.webp"
                fill
                sizes="(max-width: 700px) 116vw, 64vw"
              />
            </div>
            <Reveal>
              <h2>{c.materials}</h2>
              <p>{c.fabric}</p>
              <Link href="/collections">
                {c.curtains}
                <Icon />
              </Link>
            </Reveal>
          </div>
          <div className="q-panel q-craft">
            <div className="q-still">
              <Image
                alt=""
                src="/assets/quiet/sewing.webp"
                fill
                sizes="(max-width: 700px) 116vw, 64vw"
              />
            </div>
            <Reveal>
              <h2>
                {c.craft} <em>{c.precision}</em>
              </h2>
              <p>
                {c.detail}
                <Suspense fallback={null}>
                  <Guarantee locale={locale} />
                </Suspense>
              </p>
              <details className="q-process" id="process">
                <summary>
                  {t("process.eyebrow")}
                  <Icon name="right" />
                </summary>
                <Process />
              </details>
            </Reveal>
          </div>
        </section>
        <Suspense fallback={null}>
          <Faq locale={locale} />
        </Suspense>
        <section id="contact" className="q-panel q-consult">
          <Image
            alt=""
            src="/assets/quiet/consult.webp"
            fill
            sizes="(max-width: 700px) 165vw, 100vw"
          />
          <Reveal>
            <h2>
              {c.ask} <em>{c.finish}</em>
            </h2>
            <p>{c.explain}</p>
            <Consult>
              {c.consult}
              <Icon />
            </Consult>
          </Reveal>
        </section>
      </main>
      <MobileContactBar />
      <Footer />
    </>
  );
}
