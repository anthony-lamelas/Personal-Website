-- One row per browser. `n` is the visitor's number and is never reused.
CREATE TABLE visitors (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, at INTEGER NOT NULL);

-- The painted wall: one mark per spot, so it can never outgrow the wall, and one per visitor.
CREATE TABLE marks (spot INTEGER PRIMARY KEY, stamp TEXT NOT NULL, paint TEXT NOT NULL, initials TEXT NOT NULL, visitor TEXT NOT NULL UNIQUE, at INTEGER NOT NULL);

-- How often each network did something today. `who` is a hash made with that day's salt, and both go the next day.
CREATE TABLE networks (day TEXT NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (day, who, what));
CREATE TABLE salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
