"use client";
import { useT } from "./I18nProvider";
export default function ConciergeLink({
  kind,
  id,
}: {
  kind: string;
  id?: number;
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
    </form>
  );
}
