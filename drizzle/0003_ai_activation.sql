CREATE TABLE IF NOT EXISTS ai_activation (
  id TEXT PRIMARY KEY, device TEXT NOT NULL REFERENCES ai_device(id),
  expires INTEGER NOT NULL, browser TEXT
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS ai_browser (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, device TEXT NOT NULL REFERENCES ai_device(id),
  expires INTEGER NOT NULL
);
