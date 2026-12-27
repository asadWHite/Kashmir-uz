"use client";

import { useT } from "./I18nProvider";
import { useFavorites } from "./useLocalState";
import Link from "@/app/components/StorefrontLink";

/** Show the saved count next to the heart, without covering the icon. */
export default function FavoritesIndicator({
  className = "",
}: {
  className?: string;
}) {
  const { ids } = useFavorites();
  const { t } = useT();

  return (
    <Link
      href="/favorites"
      aria-label={[t("fav.title"), ids.length || ""].join(" ").trim()}
      className={`q-saved ${className}`}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 21s-7-4.5-9.5-9C1 8.5 3 5 6.5 5c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3C21 5 23 8.5 21.5 12 19 16.5 12 21 12 21Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
        />
      </svg>
      {ids.length > 0 && <span>{ids.length}</span>}
    </Link>
  );
}
