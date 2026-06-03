CREATE TABLE IF NOT EXISTS votes (
  poll_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL,
  weight INTEGER NOT NULL,
  has_sft INTEGER NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (poll_id, wallet_address)
);

CREATE TABLE IF NOT EXISTS vote_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poll_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL,
  weight INTEGER NOT NULL,
  has_sft INTEGER NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_votes_poll_id ON votes (poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_events_poll_id ON vote_events (poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_events_wallet ON vote_events (poll_id, wallet_address);
