BEGIN;

INSERT INTO categories (name)
VALUES
    ('Shopping'),
    ('Healthcare'),
    ('Utilities'),
    ('Education'),
    ('Travel'),
    ('Subscriptions'),
    ('Freelance'),
    ('Investments'),
    ('Personal Care')

ON CONFLICT (name) DO NOTHING;

COMMIT;