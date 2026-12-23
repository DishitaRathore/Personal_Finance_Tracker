BEGIN;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS analytics_version BIGINT
NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION bump_analytics_version()
RETURNS TRIGGER AS $$
BEGIN

    IF TG_OP = 'INSERT' THEN

        UPDATE users
        SET analytics_version = analytics_version + 1
        WHERE id = NEW.user_id;

        RETURN NEW;

    ELSIF TG_OP = 'DELETE' THEN

        UPDATE users
        SET analytics_version = analytics_version + 1
        WHERE id = OLD.user_id;

        RETURN OLD;

    ELSIF TG_OP = 'UPDATE' THEN

        UPDATE users
        SET analytics_version = analytics_version + 1
        WHERE id IN (OLD.user_id, NEW.user_id);

        RETURN NEW;

    END IF;

    RETURN NULL;

END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS transaction_analytics_trigger
ON transactions;

CREATE TRIGGER transaction_analytics_trigger
AFTER INSERT OR UPDATE OR DELETE
ON transactions
FOR EACH ROW
EXECUTE FUNCTION bump_analytics_version();

COMMIT;