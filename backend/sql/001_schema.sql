BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL CHECK (btrim(email) <> '' AND email = lower(btrim(email))),
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user', 'read-only')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS categories (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(btrim(name)) BETWEEN 1 AND 60)
);

CREATE TABLE IF NOT EXISTS transactions (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category_id integer NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN ('income', 'expense')),
  amount_paise bigint NOT NULL CHECK (amount_paise BETWEEN 1 AND 9999999999),
  occurred_on date NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 240),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tx_owner_date_id ON transactions (user_id, occurred_on DESC, id DESC);
CREATE INDEX IF NOT EXISTS tx_owner_category_date ON transactions (user_id, category_id, occurred_on DESC);

INSERT INTO categories (name) VALUES
  ('Salary'), ('Food'), ('Transport'), ('Entertainment'), ('Housing'), ('Other')
ON CONFLICT (name) DO NOTHING;

COMMIT;
