"use client";
import { useT } from "./I18nProvider";
export default function ConciergeLink({
  kind,
  id,
  compact = false,
}: {
  kind: string;
  id?: number;
  compact?: boolean;
}) {
  const { locale } = useT();
  if (!process.env.NEXT_PUBLIC_CONCIERGE_BOT) return null;
  return (
    <form
      method="post"
      action="/api/concierge/start"
      onSubmit={(e) => {
        const q = new URLSearchParams(location.search);
        e.currentTarget
          .querySelector("[name=source]")
          ?.setAttribute("value", location.pathname + "#" + kind);
        e.currentTarget
          .querySelector("[name=campaign]")
          ?.setAttribute(
            "value",
            ["utm_source", "utm_medium", "utm_campaign"]
              .map((k) => q.get(k) || "")
              .join(":"),
          );
      }}
    >
      <input type="hidden" name="source" />
      <input type="hidden" name="campaign" />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="lang" value={locale} />
      {compact ? (
        <button
          type="submit"
          aria-label={
            locale === "ru" ? "Бот Kashmir Concierge" : "Bot Kashmir Concierge"
          }
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3 text-sm text-ink transition-colors hover:border-ink hover:bg-ink hover:text-base"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <rect x="3.5" y="6.5" width="17" height="14" rx="5" />
            <path d="M12 6V3m-1.5 0h3M1 12v3m22-3v3M9 12v1.5m6-1.5v1.5M10 17h4" />
          </svg>
          {locale === "ru" ? "Бот" : "Bot"}
        </button>
      ) : (
        <button className="btn btn-ghost my-3">
          {
            {
              uz: "Telegram orqali maslahat",
              ru: "Консультация в Telegram",
              en: "Consult via Telegram",
            }[locale]
          }{" "}
          ↗
        </button>
      )}
    </form>
  );
}
