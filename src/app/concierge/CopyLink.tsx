import { useState } from "react";
import { copy, type Lang } from "@/lib/concierge/copy";
import { inviteCopy } from "@/lib/invite/copy";
import { Icon } from "./Icon";

export function CopyLink({ link, lang }: { link: string; lang: Lang }) {
  const [state, set] = useState<"idle" | "copied" | "manual">("idle");
  const label = inviteCopy[lang].copy;
  return (
    <>
      <button
        type="button"
        className="kp-copy"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            set("copied");
          } catch {
            set("manual");
          }
        }}
      >
        <Icon name={state === "copied" ? "check" : "copy"} />
        <span aria-live="polite">
          {state === "copied" ? copy(lang).copied : label}
        </span>
      </button>
      {state === "manual" && (
        <input
          className="kp-manual"
          aria-label={label}
          readOnly
          autoFocus
          value={link}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  );
}
