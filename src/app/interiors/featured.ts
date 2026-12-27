import type { InteriorView } from "@/lib/types";

// Feature the salon's selected projects without bypassing the published catalog.
const featured = [
  "zamonaviy-va-yorug-interyer-uchun-och-rangdagi-pardalar",
  "zamonaviy-kafe-uchun-rang-barang-va-qulay-interyer-dizayni",
];

export function portfolioOrder(items: InteriorView[]) {
  const rank = (item: InteriorView) => {
    const index = featured.indexOf(item.slug);
    return index < 0 ? featured.length : index;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}
