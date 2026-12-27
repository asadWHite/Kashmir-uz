"use client";
import { useT } from "./I18nProvider";
export default function Process() {
  const { t } = useT();
  return (
    <ol>
      {[1, 2, 3, 4, 5].map((i) => (
        <li key={i}>
          <strong>{t("process." + i + "t")}</strong> {t("process." + i + "d")}
        </li>
      ))}
    </ol>
  );
}
