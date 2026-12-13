import { Appearance } from "./Appearance";
import "./concierge.css";
import Poster from "./Poster";
import { language } from "@/lib/concierge/copy";
import "@fontsource/cormorant-garamond/500-italic.css";
import Concierge from "./Concierge";
export const metadata = {
  title: "Kashmir Concierge",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ poster?: string; lang?: string }>;
}) {
  const q = await searchParams;
  return (
    <Appearance>
      {q.poster === "1" ? <Poster locale={language(q.lang)} /> : <Concierge />}
    </Appearance>
  );
}
