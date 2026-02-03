CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- USERS
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL
);

-- ASSETS
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE
);

-- WALLETS
CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  asset_id UUID REFERENCES assets(id),
  type TEXT NOT NULL CHECK (type IN ('USER', 'SYSTEM')),
  UNIQUE (user_id, asset_id)
);

-- LEDGER
CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wallet_id UUID REFERENCES wallets(id),
  amount BIGINT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('DEBIT', 'CREDIT', 'MINT')),
  reference_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- IDEMPOTENCY
CREATE TABLE idempotency_keys (
  key TEXT PRIMARY KEY,
  response JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- SEED DATA
INSERT INTO assets (name) VALUES ('GOLD_COINS');

INSERT INTO users (name) VALUES ('Alice'), ('Bob');

-- SYSTEM WALLET
INSERT INTO wallets (user_id, asset_id, type)
SELECT NULL, id, 'SYSTEM' FROM assets;

-- USER WALLETS
INSERT INTO wallets (user_id, asset_id, type)
SELECT u.id, a.id, 'USER'
FROM users u CROSS JOIN assets a;

-- Modify ledger_entries to include 'MINT' entry type
ALTER TABLE ledger_entries
DROP CONSTRAINT ledger_entries_entry_type_check;

ALTER TABLE ledger_entries
ADD CONSTRAINT ledger_entries_entry_type_check
CHECK (entry_type IN ('DEBIT', 'CREDIT', 'MINT'));

