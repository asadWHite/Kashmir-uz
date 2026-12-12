CREATE TABLE ki_posters (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), uid bigint NOT NULL REFERENCES kp_codes,
 digest text NOT NULL, lang text NOT NULL CHECK(lang IN ('uz','ru','en')),
 file_id text, generated_at timestamptz, lease uuid, lease_until timestamptz,
 UNIQUE(uid,digest)
);
CREATE INDEX ki_generated ON ki_posters(generated_at,uid) WHERE generated_at IS NOT NULL;
CREATE TABLE ki_share_clicks (
 callback_id text PRIMARY KEY, poster uuid NOT NULL REFERENCES ki_posters, created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ki_share_period ON ki_share_clicks(created);
