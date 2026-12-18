import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n";
import { localePath } from "@/lib/locale/routes";
import { absoluteUrl } from "@/lib/site";

export { SITE_URL, absoluteUrl, PRODUCTION_SITE_URL } from "@/lib/site";

export const OG_LOCALE: Record<Locale, string> = {
  ru: "ru_RU",
  uz: "uz_UZ",
  en: "en_US",
};

export function alternateUrls(path: string, locales: readonly Locale[] = LOCALES) {
  const links: Record<string, string> = {};
  for (const locale of locales) links[locale] = absoluteUrl(localePath(path, locale));
  if (links[DEFAULT_LOCALE]) links["x-default"] = links[DEFAULT_LOCALE];
  return links;
}

export type SeoCopy = { title: string; description: string };

export const HOME_SEO: Record<Locale, SeoCopy> = {
  ru: {
    title: "Шторы и жалюзи на заказ в Ташкенте | Kashmir Decor",
    description: "Выберите шторы, тюль и рулонные жалюзи для дома или офиса в Ташкенте. Посмотрите работы Kashmir Decor и запишитесь на замер.",
  },
  uz: {
    title: "Toshkentda pardalar va jalyuzilar | Kashmir Decor",
    description: "Uy yoki ofis uchun parda, tyul va rulonli jalyuzi tanlang. Kashmir Decor loyihalarini ko‘ring va Toshkentda o‘lchovga buyurtma bering.",
  },
  en: {
    title: "Custom Curtains and Blinds in Tashkent | Kashmir Decor",
    description: "Explore made-to-measure curtains, sheers and roller blinds for your home or office. View Kashmir Decor projects and book a measurement in Tashkent.",
  },
};

export const BLINDS_SEO: Record<Locale, SeoCopy> = {
  ru: {
    title: "Рулонные жалюзи «День-ночь» в Ташкенте | Kashmir Decor",
    description: "Сравните оттенки рулонных штор «День-ночь» по фотографиям в каталоге. Подберите жалюзи под освещение комнаты и закажите замер в Ташкенте.",
  },
  uz: {
    title: "Toshkentda rulonli jalyuzilar | Kashmir Decor",
    description: "«Kun-tun» jalyuzilarining ranglarini katalogdagi suratlarda solishtiring. Xonangizga mos modelni tanlang va Toshkentda o‘lchovga buyurtma bering.",
  },
  en: {
    title: "Day and Night Roller Blinds in Tashkent | Kashmir Decor",
    description: "Compare day and night roller blinds in the photo catalogue, choose a shade for your room and arrange a measurement in Tashkent.",
  },
};

export const COLLECTIONS_SEO: Record<Locale, SeoCopy> = {
  ru: {
    title: "Шторы в Ташкенте — коллекция | Kashmir Decor",
    description:
      "Шторы в Ташкенте: портьеры, тюль и интерьерный текстиль. Подберём ткань, выполним пошив и установку.",
  },
  uz: {
    title: "Pardalar kolleksiyasi — Toshkent | Kashmir Decor",
    description:
      "Toshkentdagi pardalar kolleksiyasi: portyeralar, tyul va interyer tekstili. Mato tanlash, tikish va o‘rnatish.",
  },
  en: {
    title: "Curtain collection — Tashkent | Kashmir Decor",
    description:
      "The curtain collection in Tashkent: drapes, tulle and interior textiles. Fabric selection, tailoring and installation.",
  },
};

export const INTERIORS_SEO: Record<Locale, SeoCopy> = {
  ru: {
    title: "Шторы в Ташкенте — интерьеры | Kashmir Decor",
    description:
      "Шторы в Ташкенте в интерьерных проектах Kashmir Decor: пошив штор, тюль и текстиль для спокойных пространств.",
  },
  uz: {
    title: "Interyer loyihalari — Toshkent | Kashmir Decor",
    description:
      "Kashmir Decor interyer loyihalari: Toshkentda pardalar tikish, tyul va xotirjam makonlar uchun tekstil.",
  },
  en: {
    title: "Interior projects — Tashkent | Kashmir Decor",
    description:
      "Interior projects by Kashmir Decor in Tashkent: curtain tailoring, tulle and textiles for calm spaces.",
  },
};

export const GALLERY_SEO: Record<Locale, SeoCopy> = {
  ru: {
    title: "Шторы в Ташкенте — галерея | Kashmir Decor",
    description:
      "Галерея штор в Ташкенте: портьеры, тюль, интерьерный текстиль и реализованные проекты Kashmir Decor.",
  },
  uz: {
    title: "Galereya — Toshkent pardalari | Kashmir Decor",
    description:
      "Toshkentdagi pardalar galereyasi: portyeralar, tyul, interyer tekstili va amalga oshirilgan loyihalar.",
  },
  en: {
    title: "Gallery — curtains in Tashkent | Kashmir Decor",
    description:
      "Curtain gallery in Tashkent: drapes, tulle, interior textiles and completed Kashmir Decor projects.",
  },
};

export function pageMetadata(
  path: string,
  locale: Locale,
  copy: SeoCopy,
  image?: string | null,
  locales: readonly Locale[] = LOCALES,
): Metadata {
  if (!locales.includes(locale)) return { robots: { index: false, follow: true } };
  const languages = alternateUrls(path, locales);
  const canonical = languages[locale];
  const title = /kashmir\s+decor/i.test(copy.title) ? copy.title : copy.title + " | Kashmir Decor";
  const description = copy.description.trim().replace(/\s+/g, " ");
  const photo = image && /^(?:https?:\/\/|\/(?!\/))/i.test(image) ? image : "/assets/hero.jpg";
  const url = photo.startsWith("/") ? absoluteUrl(photo) : photo;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical, languages },
    openGraph: {
      type: "website", siteName: "Kashmir Decor", title, description, url: canonical,
      locale: OG_LOCALE[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images: [{ url, alt: copy.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [url] },
  };
}
