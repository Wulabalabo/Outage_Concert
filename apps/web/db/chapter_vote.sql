CREATE TABLE IF NOT EXISTS votes (
  poll_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL CHECK (
    option_id IN (
      'beg_for_liquidity',
      'justin_bieber_concert',
      'airdrop_10000',
      'emergency_control_room',
      'burn_become_outage'
    )
  ),
  weight INTEGER NOT NULL CHECK (weight IN (1, 100)),
  has_sft INTEGER NOT NULL CHECK (has_sft IN (0, 1)),
  nonce TEXT NOT NULL,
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
  option_id TEXT NOT NULL CHECK (
    option_id IN (
      'beg_for_liquidity',
      'justin_bieber_concert',
      'airdrop_10000',
      'emergency_control_room',
      'burn_become_outage'
    )
  ),
  weight INTEGER NOT NULL CHECK (weight IN (1, 100)),
  has_sft INTEGER NOT NULL CHECK (has_sft IN (0, 1)),
  nonce TEXT NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_votes_poll_id ON votes (poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_events_poll_id ON vote_events (poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_events_wallet ON vote_events (poll_id, wallet_address);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vote_events_nonce ON vote_events (poll_id, wallet_address, nonce);

CREATE TABLE IF NOT EXISTS poll_admin_state (
  poll_id TEXT PRIMARY KEY,
  is_closed INTEGER NOT NULL CHECK (is_closed IN (0, 1)),
  closed_at TEXT,
  reopened_at TEXT,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS signal_proposals (
  proposal_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('signal-only', 'queued', 'executed', 'rejected')),
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS signal_votes (
  proposal_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL,
  weight INTEGER NOT NULL CHECK (weight IN (1, 100)),
  has_sft INTEGER NOT NULL CHECK (has_sft IN (0, 1)),
  nonce TEXT NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (proposal_id, wallet_address)
);

CREATE TABLE IF NOT EXISTS signal_vote_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proposal_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL,
  weight INTEGER NOT NULL CHECK (weight IN (1, 100)),
  has_sft INTEGER NOT NULL CHECK (has_sft IN (0, 1)),
  nonce TEXT NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_signal_votes_proposal_id ON signal_votes (proposal_id);
CREATE INDEX IF NOT EXISTS idx_signal_vote_events_proposal_id ON signal_vote_events (proposal_id);
CREATE INDEX IF NOT EXISTS idx_signal_vote_events_wallet ON signal_vote_events (proposal_id, wallet_address);
CREATE UNIQUE INDEX IF NOT EXISTS idx_signal_vote_events_nonce
  ON signal_vote_events (proposal_id, wallet_address, nonce);
