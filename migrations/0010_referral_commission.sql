-- Existing claims retain their promised accessory. New claims use the 3% terms.
ALTER TABLE kp_claims ADD COLUMN commission boolean NOT NULL DEFAULT false;
ALTER TABLE kp_claims ALTER COLUMN commission SET DEFAULT true;
ALTER TABLE kp_claims ADD COLUMN payout_uzs bigint;
ALTER TABLE kp_claims ADD CONSTRAINT kp_payout_amount CHECK (
 (payout_uzs IS NULL AND (NOT commission OR state NOT IN ('approved','given')))
 OR (commission AND payout_uzs IS NOT NULL AND revenue_uzs IS NOT NULL AND revenue_uzs>0
 AND payout_uzs=round(revenue_uzs::numeric*0.03) AND state IN ('approved','given','cancelled'))
);
