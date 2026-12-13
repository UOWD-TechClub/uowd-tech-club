-- Admin portal: accounts, sessions, editable site content, the contact inbox
-- and an activity log. Apply with `npm run db:migrate:local` (or :remote).

CREATE TABLE admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);

-- Only a SHA-256 of each session token is stored, so a leaked table cannot be
-- replayed as a cookie.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_admin ON sessions(admin_id);

-- Failed sign-ins, for locking an email out after too many tries.
CREATE TABLE login_attempts (
  email TEXT NOT NULL COLLATE NOCASE,
  at INTEGER NOT NULL
);
CREATE INDEX login_attempts_email ON login_attempts(email, at);

-- One JSON document per section of the site ("events", "news", "gallery",
-- "teams"). A section with no row shows the content built into the code.
CREATE TABLE content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  read_at INTEGER,
  archived INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX messages_created ON messages(archived, created_at DESC);

CREATE TABLE activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  admin TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL
);
CREATE INDEX activity_at ON activity(at DESC);

-- Uploaded images, kept in the MEDIA R2 bucket under `key`.
CREATE TABLE media (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  uploaded_at INTEGER NOT NULL,
  uploaded_by TEXT NOT NULL
);
