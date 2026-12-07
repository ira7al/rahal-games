-- Rahal Games schema (D1 / SQLite). One ledger for the whole site: the six
-- classic chip games, the 500-game library and the studio all spend the same
-- `users.chips`, and every movement is a row in `ledger`.
-- Identity: a studio (SSO) account has no email and no password at all, so both
-- columns allow NULL and we never invent a placeholder address or a random hash.
-- UNIQUE still holds for the rows that do carry an email: SQLite allows many
-- NULLs in a UNIQUE column, so any number of SSO accounts can sit alongside.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  name TEXT,
  pass TEXT,
  chips INTEGER NOT NULL DEFAULT 1000,
  server_seed TEXT NOT NULL,
  client_seed TEXT NOT NULL,
  nonce INTEGER NOT NULL DEFAULT 0,
  last_daily INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  studio_sub TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '',
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  game TEXT,
  amount INTEGER NOT NULL,
  payout INTEGER NOT NULL,
  detail TEXT,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rounds (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  extra INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL,
  ts INTEGER NOT NULL,
  claimed_at INTEGER,
  actions TEXT NOT NULL DEFAULT '[]',
  nonces TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS ledger_user_ts ON ledger (user_id, ts);
CREATE INDEX IF NOT EXISTS bets_user_ts ON bets (user_id, ts);
CREATE INDEX IF NOT EXISTS rounds_user ON rounds (user_id, game_id);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);
