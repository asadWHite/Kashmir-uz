// Reference only the two published projects when reviewing the home page
// on Vercel without a preview catalog. The public media route only serves
// active work. This preview does not connect to the production database.
import { PRODUCTION_SITE_URL } from "@/lib/site";
import type { Locale } from "@/lib/i18n";
const published = [
  {
    id: 5,
    slug: "zamonaviy-va-yorug-interyer-uchun-och-rangdagi-pardalar",
    url: "/api/media/interiors/5?v=1794722542181&w=1024&q=75",
    titles: {
      uz: "Zamonaviy va yorug' interyer uchun och rangdagi pardalar",
      ru: "Светлые и элегантные шторы для современного интерьера",
      en: "Light and Elegant Curtains for a Modern Interior",
    },
  },
  {
    id: 1,
    slug: "zamonaviy-kafe-uchun-rang-barang-va-qulay-interyer-dizayni",
    url: "/api/media/interiors/1?v=1794721268191&w=1024&q=75",
    titles: {
      uz: "Zamonaviy kafe uchun rang-barang va qulay interyer dizayni",
      ru: "Яркий и уютный интерьер современного кафе",
      en: "Bright and Cozy Interior Design for a Modern Café",
    },
  },
];
export function previewPortfolio(locale: Locale) {
  return published.map(({ id, slug, url, titles }) => ({
    id,
    slug,
    title: titles[locale],
    imageUrl: PRODUCTION_SITE_URL + url,
  }));
}
