export function socialUrl(platform: "instagram" | "telegram", value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const hosts = platform === "instagram"
    ? ["instagram.com", "www.instagram.com"]
    : ["t.me", "telegram.me", "www.t.me", "www.telegram.me"];
  const input = value.trim();
  const address = input.startsWith("@") ? `https://${hosts[0]}/${input.slice(1)}` : input;
  try {
    const url = new URL(address.includes("://") ? address : `https://${address}`);
    if (!hosts.includes(url.hostname) || !["http:", "https:"].includes(url.protocol)
      || url.username || url.password || url.port || url.pathname === "/") return null;
    url.protocol = "https:";
    return url.href;
  } catch {
    return null;
  }
}
