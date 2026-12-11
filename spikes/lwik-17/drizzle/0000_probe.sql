CREATE TABLE probe_run (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  payload TEXT NOT NULL,
  digest TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX probe_run_owner ON probe_run(owner, created_at);
--> statement-breakpoint
CREATE VIRTUAL TABLE probe_search USING fts5(
  id UNINDEXED, owner UNINDEXED, payload, tokenize = 'unicode61 remove_diacritics 2'
);
