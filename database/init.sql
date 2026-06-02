PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'org_admin', 'staff', 'family')),
  region TEXT DEFAULT '示例区域',
  staff_name TEXT,
  bound_user_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT '女',
  age INTEGER NOT NULL,
  phone TEXT,
  email TEXT,
  staff TEXT,
  region TEXT DEFAULT '示例区域',
  status TEXT NOT NULL DEFAULT '轻度关注',
  risk_level TEXT NOT NULL DEFAULT '中',
  avatar_url TEXT,
  note TEXT,
  last_observe TEXT,
  composite_score INTEGER DEFAULT 70,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS observations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  gait_score INTEGER NOT NULL,
  voice_score INTEGER NOT NULL,
  eeg_score INTEGER NOT NULL,
  composite_score INTEGER NOT NULL,
  level TEXT NOT NULL,
  factors TEXT DEFAULT '[]',
  suggestions TEXT DEFAULT '[]',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('pdf', 'docx')),
  title TEXT,
  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  severity TEXT NOT NULL DEFAULT 'warning',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
