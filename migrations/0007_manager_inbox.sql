-- Only future requests enter the inbox. Existing customer data stays in its original table.
CREATE TABLE manager_inbox (
 id serial PRIMARY KEY,
 contact_id integer UNIQUE REFERENCES contact_messages ON DELETE CASCADE,
 lead_id integer UNIQUE REFERENCES leads ON DELETE CASCADE,
 request_id integer UNIQUE REFERENCES kc_requests ON DELETE CASCADE,
 CHECK (num_nonnulls(contact_id,lead_id,request_id)=1),
 source text NOT NULL, lang text NOT NULL CHECK(lang IN ('uz','ru','en')),
 dedupe text UNIQUE, status text NOT NULL CHECK(status IN ('NEW','IN_PROGRESS','COMPLETED','CANCELLED')),
 manager_id bigint, manager_name text, accepted_at timestamptz, completed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), chat_id bigint, message_id bigint,
 version int NOT NULL DEFAULT 0, delivery text NOT NULL DEFAULT 'pending',
 attempts int NOT NULL DEFAULT 0, due timestamptz NOT NULL DEFAULT now(), lease uuid, lease_until timestamptz,
 UNIQUE(chat_id,message_id)
);
CREATE INDEX manager_due ON manager_inbox(due) WHERE delivery <> 'sent';
CREATE TABLE manager_actions (
 id bigserial PRIMARY KEY, inbox_id integer NOT NULL REFERENCES manager_inbox ON DELETE CASCADE,
 manager_id bigint NOT NULL, action text NOT NULL, created_at timestamptz DEFAULT now() NOT NULL
);
CREATE FUNCTION sync_manager_inbox() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_catalog AS $$
DECLARE s text; loc text; src text;
BEGIN
 IF TG_OP='INSERT' THEN
  loc:=coalesce(nullif(current_setting('kashmir.lang',true),''),'uz');
  src:='website';
  IF TG_TABLE_NAME='kc_requests' THEN
   SELECT lang INTO loc FROM kc_customers WHERE uid=NEW.uid;
   src:=CASE WHEN current_setting('kashmir.channel',true)='bot' THEN 'bot' WHEN NEW.link IS NOT NULL THEN 'website_app' ELSE 'app' END;
  END IF;
  INSERT INTO manager_inbox(contact_id,lead_id,request_id,source,lang,dedupe,status)
  VALUES(CASE WHEN TG_TABLE_NAME='contact_messages' THEN NEW.id END,CASE WHEN TG_TABLE_NAME='leads' THEN NEW.id END,
  CASE WHEN TG_TABLE_NAME='kc_requests' THEN NEW.id END,src,loc,nullif(current_setting('kashmir.dedupe',true),''),'NEW');
  RETURN NEW;
 END IF;
 IF OLD.status IS NOT DISTINCT FROM NEW.status THEN RETURN NEW; END IF;
 s:=CASE WHEN NEW.status::text IN ('new','0') THEN 'NEW' WHEN NEW.status::text IN ('converted','4') THEN 'COMPLETED'
 WHEN NEW.status::text IN ('closed','5') THEN 'CANCELLED' ELSE 'IN_PROGRESS' END;
 UPDATE manager_inbox SET status=s,version=version+1,delivery='pending',due=now(),attempts=0,
 manager_id=CASE WHEN s<>'NEW' THEN manager_id END,manager_name=CASE WHEN s<>'NEW' THEN manager_name END,
 accepted_at=CASE WHEN s='IN_PROGRESS' THEN coalesce(accepted_at,now()) WHEN s<>'NEW' THEN accepted_at END,
 completed_at=CASE WHEN s IN ('COMPLETED','CANCELLED') THEN now() END
 WHERE (TG_TABLE_NAME='contact_messages' AND contact_id=NEW.id) OR (TG_TABLE_NAME='leads' AND lead_id=NEW.id) OR (TG_TABLE_NAME='kc_requests' AND request_id=NEW.id);
 RETURN NEW;
END $$;
CREATE TRIGGER manager_contact AFTER INSERT OR UPDATE OF status ON contact_messages FOR EACH ROW EXECUTE FUNCTION sync_manager_inbox();
CREATE TRIGGER manager_lead AFTER INSERT OR UPDATE OF status ON leads FOR EACH ROW EXECUTE FUNCTION sync_manager_inbox();
CREATE TRIGGER manager_request AFTER INSERT OR UPDATE OF status ON kc_requests FOR EACH ROW EXECUTE FUNCTION sync_manager_inbox();
ALTER TABLE kc_customers ADD COLUMN request_until timestamptz;
