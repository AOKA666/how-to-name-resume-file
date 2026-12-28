-- How to Name Resume File — the site's own D1 tables.
--
-- The generator runs entirely in the visitor's browser, so the only personal
-- data this site ever stores is what a visitor chooses to send through the
-- contact form on /contact/, plus the anonymous first-party event rows the
-- kit reports. The table and its column names are the platform's contract
-- (owner-accounts.md): id, path, payload (JSON), created_at.

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_shipsite_contact_messages_created_at
  ON shipsite_contact_messages (created_at DESC);

-- The kit's first-party event sink. Aggregate rows carry no identifier:
-- sid and attempt_id are dropped by the Worker before the row is written.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  sid TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_created_at
  ON shipsite_events (created_at DESC);
