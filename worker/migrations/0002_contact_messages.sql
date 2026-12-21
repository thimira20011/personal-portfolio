-- Contact inbox table for first-party POST /api/contact endpoint

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'General',
  message TEXT NOT NULL,
  country TEXT,
  city TEXT,
  delivered_via TEXT NOT NULL DEFAULT 'd1',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON contact_messages (created_at DESC);
