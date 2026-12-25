ALTER TABLE kc_order_events ALTER COLUMN actor DROP NOT NULL;
ALTER TABLE kc_order_events ADD COLUMN manager_uid bigint;
ALTER TABLE kc_order_events ADD CONSTRAINT kc_order_events_actor_check CHECK (num_nonnulls(actor,manager_uid)=1 AND (manager_uid IS NULL OR manager_uid>0));
