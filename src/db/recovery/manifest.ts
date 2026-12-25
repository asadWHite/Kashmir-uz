// Deliberate allowlist. Historical 0001/0002 are subsumed; 0003 contains optional
// content and MUST NOT be executed by schema recovery. Append future DDL here.
// 0004 adds first-party visitor analytics (analytics_visitors / analytics_sessions /
// analytics_events). It is additive only and is applied by `npm run db:migrate`
// before the analytics code is considered live; the application degrades
// gracefully (tracking no-ops, dashboard shows an empty state) until then.
export const migrations = [
  { id: "0000_production_baseline", checksum: "7a7a8679a16133cf57779d976124041d8f34eabe5b39af3639b40012e8dacf06" },
  { id: "0004_visitor_analytics", checksum: "73ef31f50069fe2d23e75fc8b2711548b45ddc4947324b09247d3dc23242d344" },
  { id: "0005_blinds_catalog", checksum: "ebd31f3697b5f9965d3271bfb6a45efb609c2611c8c706f0f8a8b47ea345f5be" },
  { id: "0006_concierge", checksum: "747017fe0efa239319be57cd4a900fd522627423231e52c10059747578050645" },
  { id: "0007_manager_inbox", checksum: "e4fa3b6ebb60626a1241da4a15cad874d4294a9b84f76b7a97d52e40656e761a" },
  { id: "0008_concierge_reports", checksum: "5f14ca57fbbab371aedca4633ae7f6177a4678495a6626e50b433d79b2565c59" },
  { id: "0009_privilege", checksum: "33b3e9e481f807a5906fedebc1e39d68c9489d44c20461e4bed4a507ea9e155d" },
  { id: "0010_referral_commission", checksum: "e074015f67d314853c98ee4f2938aea4272985b5137360aed7074c5fe1f9dc73" },
  { id: "0011_recurring_referral", checksum: "f606451d21865847e72dd4d73987bdb57657540ce48fc3b6d7b50bc1476d7fa4" },
  { id: "0012_invite_posters", checksum: "3b1650b2162660a3e52fcc1d1bed1ee3678fdd8e41ba86a763031babbf55af42" },
  { id: "0013_kashmir_orders", checksum: "bafade1a856c0c3842e30c28b79fb121bf34d6d40617b7505efaae35764ac713" },
  { id: "0014_order_manager_audit", checksum: "adfbe3696966439502eb2963da397093e32115982ee7370e4d15f565a1180cb2" },
];
export const MIGRATION_LOCK = 741903261;
