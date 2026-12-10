CREATE TABLE kp_codes (
 uid bigint PRIMARY KEY, code uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
 lang text NOT NULL CHECK(lang IN ('uz','ru','en')), created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE kp_referrals (
 uid bigint PRIMARY KEY REFERENCES kc_customers, inviter bigint NOT NULL REFERENCES kp_codes,
 created timestamptz NOT NULL DEFAULT now(), CHECK(uid<>inviter)
);
CREATE INDEX kp_by_inviter ON kp_referrals(inviter);
CREATE TABLE kp_claims (
 request integer PRIMARY KEY REFERENCES kc_requests, uid bigint NOT NULL REFERENCES kp_referrals,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','given','cancelled')),
 created timestamptz NOT NULL DEFAULT now(), notice_due timestamptz,
 cost_uzs bigint CHECK(cost_uzs>=0), revenue_uzs bigint CHECK(revenue_uzs>=0)
);
CREATE UNIQUE INDEX kp_one_gift ON kp_claims(uid) WHERE state IN ('approved','given');
CREATE INDEX kp_claim_owner ON kp_claims(uid);
CREATE INDEX kp_notify ON kp_claims(notice_due) WHERE notice_due IS NOT NULL;
CREATE TABLE kp_history (
 request integer NOT NULL REFERENCES kp_claims, state text NOT NULL, actor bigint NOT NULL,
 created timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(request,state)
);
CREATE INDEX kp_history_period ON kp_history(created);
CREATE TABLE kp_activity (
 kind text NOT NULL CHECK(kind IN ('inline','visit')), event_key text NOT NULL,
 owner_id bigint NOT NULL REFERENCES kp_codes, created timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(kind,event_key)
);
CREATE INDEX kp_activity_period ON kp_activity(created);
CREATE INDEX kp_codes_period ON kp_codes(created);
CREATE INDEX kp_referrals_period ON kp_referrals(created);
CREATE INDEX kp_claims_period ON kp_claims(created);
CREATE FUNCTION kp_attach_request() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO kp_claims(request,uid) SELECT NEW.id,uid FROM kp_referrals WHERE uid=NEW.uid;
 RETURN NEW;
END $$;
CREATE TRIGGER kp_request AFTER INSERT ON kc_requests FOR EACH ROW EXECUTE FUNCTION kp_attach_request();
