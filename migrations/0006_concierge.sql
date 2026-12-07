CREATE TABLE kc_customers (
 uid bigint PRIMARY KEY, lang text NOT NULL DEFAULT 'uz' CHECK(lang IN ('uz','ru','en')),
 name text, phone text
);
CREATE TABLE kc_links (
 id uuid PRIMARY KEY, product jsonb, service int NOT NULL, source text NOT NULL,
 campaign text, uid bigint REFERENCES kc_customers, created timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE kc_requests (
 id serial PRIMARY KEY, uid bigint NOT NULL REFERENCES kc_customers, nonce uuid NOT NULL,
 link uuid REFERENCES kc_links, service int NOT NULL CHECK(service BETWEEN 0 AND 4),
 name text NOT NULL, phone text NOT NULL, details jsonb NOT NULL,
 status int DEFAULT 0 NOT NULL CHECK(status BETWEEN 0 AND 5),
 specialist text, appointment text, reply text, created timestamptz DEFAULT now() NOT NULL,
 version int DEFAULT 0 NOT NULL, UNIQUE(uid,nonce)
);
CREATE INDEX kc_owner ON kc_requests(uid,id DESC);
CREATE INDEX kc_queue ON kc_requests(status,service,id DESC);
CREATE INDEX kc_origin ON kc_requests(link);
CREATE TABLE kc_photos(id uuid PRIMARY KEY, request int NOT NULL REFERENCES kc_requests, photo bytea NOT NULL);
CREATE INDEX kc_album ON kc_photos(request);
CREATE TABLE kc_history (
 id serial PRIMARY KEY, request int NOT NULL REFERENCES kc_requests,
 actor int REFERENCES admin_users, status int NOT NULL, specialist text, appointment text, note text, reply text,
 created timestamptz DEFAULT now() NOT NULL, delivery text NOT NULL DEFAULT 'pending'
);
CREATE INDEX kc_timeline ON kc_history(request,id);
CREATE TABLE kc_events (
 id bigserial PRIMARY KEY, kind text NOT NULL, link uuid REFERENCES kc_links,
 service int, update_id bigint UNIQUE, created timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX kc_funnel ON kc_events(kind,created);
CREATE TABLE kc_limits (bucket text PRIMARY KEY, hits int NOT NULL, expires timestamptz NOT NULL);
