CREATE TABLE wiki (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL, scope TEXT NOT NULL,
  level TEXT NOT NULL, locale TEXT NOT NULL DEFAULT 'hu', status TEXT NOT NULL DEFAULT 'draft',
  plan TEXT, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX wiki_owner ON wiki(owner, created);
--> statement-breakpoint
CREATE TABLE article (
  id TEXT PRIMARY KEY, wiki TEXT NOT NULL REFERENCES wiki(id), title TEXT NOT NULL,
  pos INTEGER NOT NULL, requires TEXT NOT NULL DEFAULT '[]', head TEXT,
  UNIQUE(wiki, pos)
);
--> statement-breakpoint
CREATE TABLE revision (
  id TEXT PRIMARY KEY, article TEXT NOT NULL REFERENCES article(id), digest TEXT NOT NULL,
  model TEXT NOT NULL, method TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX revision_article ON revision(article,created);
--> statement-breakpoint
CREATE TABLE job (
  id TEXT PRIMARY KEY, wiki TEXT NOT NULL REFERENCES wiki(id), article TEXT REFERENCES article(id),
  kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'queued', input TEXT NOT NULL,
  attempt INTEGER NOT NULL DEFAULT 0, lease TEXT, expires INTEGER, result TEXT, error TEXT,
  created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX job_queue ON job(wiki,status,created);
--> statement-breakpoint
CREATE TABLE learning (
  owner TEXT NOT NULL, article TEXT NOT NULL REFERENCES article(id), mark INTEGER NOT NULL DEFAULT 0,
  done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(owner,article)
);
--> statement-breakpoint
CREATE VIRTUAL TABLE search USING fts5(
  id UNINDEXED, wiki UNINDEXED, title, words, tokenize='unicode61 remove_diacritics 2'
);
