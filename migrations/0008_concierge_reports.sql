-- Existing customers are returning. Do not invent their registration dates.
ALTER TABLE kc_customers ADD COLUMN first_seen timestamptz;
ALTER TABLE kc_customers ALTER COLUMN first_seen SET DEFAULT now();
ALTER TABLE kc_events ADD COLUMN uid bigint REFERENCES kc_customers,
 ADD COLUMN entry text CHECK(entry IN ('site','direct','unknown'));
CREATE INDEX kc_visits ON kc_events(created,uid) WHERE uid IS NOT NULL;
CREATE INDEX inbox_period ON manager_inbox(created_at);
CREATE TABLE kc_reporting (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 started timestamptz NOT NULL DEFAULT now(),
 next_end timestamptz NOT NULL
);
INSERT INTO kc_reporting(next_end) VALUES (
 ((now() AT TIME ZONE 'Asia/Tashkent')::date +
  CASE WHEN (now() AT TIME ZONE 'Asia/Tashkent')::time < time '20:00' THEN 2 ELSE 3 END + time '20:00') AT TIME ZONE 'Asia/Tashkent'
);
CREATE TABLE kc_reports (
 key text PRIMARY KEY, from_at timestamptz NOT NULL, until_at timestamptz NOT NULL,
 CHECK(from_at < until_at), body text, attempts integer NOT NULL DEFAULT 0,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','uncertain')),
 due timestamptz DEFAULT now() NOT NULL, sent_at timestamptz, message_id bigint
);
CREATE INDEX kc_reports_due ON kc_reports(due) WHERE state='pending';
