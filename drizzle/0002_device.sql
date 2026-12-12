CREATE TABLE IF NOT EXISTS ai_device (
  id TEXT PRIMARY KEY, owner TEXT, seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS ai_exchange (
  id TEXT PRIMARY KEY, device TEXT NOT NULL REFERENCES ai_device(id),
  state TEXT NOT NULL DEFAULT 'queued', body TEXT, result TEXT, expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS ai_exchange_device ON ai_exchange (device, state, expires);
