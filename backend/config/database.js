const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const configuredFile = process.env.DATABASE_FILE || './database/waste-monitor.db';
const databaseFile = path.resolve(__dirname, '..', configuredFile);
fs.mkdirSync(path.dirname(databaseFile), { recursive: true });

const db = new Database(databaseFile);
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 2 AND 100),
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    phone TEXT NOT NULL CHECK(length(trim(phone)) BETWEEN 7 AND 25),
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'citizen' CHECK(role IN ('citizen', 'admin')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 4 AND 120),
    description TEXT NOT NULL CHECK(length(trim(description)) BETWEEN 10 AND 3000),
    category TEXT NOT NULL CHECK(category IN ('Household waste', 'Construction debris', 'Plastic waste', 'Overflowing bin', 'Other')),
    image TEXT,
    latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),
    longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),
    address TEXT NOT NULL CHECK(length(trim(address)) BETWEEN 3 AND 250),
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK(status IN ('Submitted', 'Pending', 'In Progress', 'Resolved', 'Rejected')),
    admin_response TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_complaints_user ON complaints(user_id);
  CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
  CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(created_at DESC);
`);

module.exports = db;
