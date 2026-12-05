-- One row per vote. The primary key gives "one vote per device per poll".
CREATE TABLE IF NOT EXISTS votes (
  poll_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  option_id TEXT NOT NULL,
  other_text TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (poll_id, device_id)
) WITHOUT ROWID;

-- Used to limit how many votes one network (hashed IP) can send.
CREATE INDEX IF NOT EXISTS votes_poll_ip ON votes (poll_id, ip_hash);

-- Running totals, so reading results touches a few rows instead of every vote.
CREATE TABLE IF NOT EXISTS vote_tallies (
  poll_id TEXT NOT NULL,
  option_id TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (poll_id, option_id)
) WITHOUT ROWID;
