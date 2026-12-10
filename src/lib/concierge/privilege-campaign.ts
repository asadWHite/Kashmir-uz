const campaign = "telegram:referral:kashmir_privilege";
const key = "kashmir.privilege.campaign";
export function websiteCampaign(params: URLSearchParams) {
  const source = ["utm_source", "utm_medium", "utm_campaign"]
    .map((k) => params.get(k) || "")
    .join(":");
  const code = params.get("utm_content") || "";
  const current =
    source === campaign && /^[a-f0-9]{32}$/.test(code)
      ? source + ":" + code
      : source;
  try {
    if (current.startsWith(campaign + ":"))
      sessionStorage.setItem(key, current);
    else if (source !== "::") sessionStorage.removeItem(key);
    else return sessionStorage.getItem(key) || source;
  } catch {
    /* A private browser can disable session storage. */
  }
  return current;
}
export function campaignReferral(value: string | undefined) {
  return value &&
    /^telegram:referral:kashmir_privilege:[a-f0-9]{32}$/.test(value)
    ? value.slice(-32)
    : "";
}
