-- Retain the original accessory policy. Commission is unique per request (primary key).
CREATE UNIQUE INDEX kp_one_legacy_gift ON kp_claims(uid)
 WHERE NOT commission AND state IN ('approved','given');
DROP INDEX kp_one_gift;
