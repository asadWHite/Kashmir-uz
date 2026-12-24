CREATE TABLE kc_orders (
 request int PRIMARY KEY REFERENCES kc_requests(id),
 stage int NOT NULL CHECK(stage BETWEEN 0 AND 6),
 total bigint CHECK(total BETWEEN 0 AND 1000000000000),
 paid bigint NOT NULL DEFAULT 0 CHECK(paid BETWEEN 0 AND 1000000000000),
 installation text NOT NULL DEFAULT '',
 public_note text NOT NULL DEFAULT '',
 version int NOT NULL DEFAULT 0,
 updated timestamptz NOT NULL DEFAULT now(),
 CHECK ((total IS NULL AND paid=0) OR (total IS NOT NULL AND paid<=total))
);
CREATE TABLE kc_order_events (
 id serial PRIMARY KEY,
 request int NOT NULL REFERENCES kc_orders(request),
 actor int NOT NULL REFERENCES admin_users(id),
 stage int NOT NULL CHECK(stage BETWEEN 0 AND 6),
 snapshot jsonb NOT NULL,
 created timestamptz NOT NULL DEFAULT now(),
 delivery text NOT NULL DEFAULT 'pending' CHECK(delivery IN ('pending','sending','sent','failed','internal'))
);
CREATE INDEX kc_order_timeline ON kc_order_events(request,id DESC);
