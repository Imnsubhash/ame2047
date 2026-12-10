-- AME2047: activity history for signed-in users.
-- Safe to run more than once.
-- Run once in Cloudflare (D1 console, or: npx wrangler d1 execute <DB_NAME> --remote --file=db/migrations/0001_activity.sql)

-- One row per page a signed-in user opened (at most once per page every 30 minutes).
CREATE TABLE IF NOT EXISTS page_views (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT    NOT NULL,
  path       TEXT    NOT NULL,
  title      TEXT,
  created_at INTEGER NOT NULL
);
-- One index only: every index adds a written row per insert, and D1 bills rows written.
CREATE INDEX IF NOT EXISTS idx_page_views_user_path_time ON page_views (user_id, path, created_at);

-- One row per finished quiz / mock-test chapter.
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      TEXT    NOT NULL,
  quiz         TEXT    NOT NULL,   -- e.g. 'module-mock-m3', 'room-wiring'
  quiz_title   TEXT,
  path         TEXT    NOT NULL,   -- page the quiz is on
  chapter      TEXT    NOT NULL DEFAULT '',  -- chapter id within the quiz ('' if none)
  chapter_name TEXT,
  score        INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  answered     INTEGER,
  duration_s   INTEGER,
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_quiz ON quiz_attempts (user_id, quiz, chapter, created_at);

-- Speed up "my upvotes" / "my comments" on the My activity page, and the expired-session cleanup at sign-in.
CREATE INDEX IF NOT EXISTS idx_votes_user_time ON votes (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_user_time ON comments (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);
