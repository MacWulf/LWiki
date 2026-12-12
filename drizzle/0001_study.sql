CREATE TABLE IF NOT EXISTS study_position (
  owner TEXT NOT NULL, wiki TEXT NOT NULL REFERENCES wiki(id),
  mode TEXT NOT NULL CHECK(mode IN ('reader','practice')),
  article TEXT NOT NULL REFERENCES article(id), version TEXT NOT NULL,
  point TEXT NOT NULL, updated INTEGER NOT NULL,
  PRIMARY KEY(owner,wiki,mode)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS study_confidence (
  owner TEXT NOT NULL, wiki TEXT NOT NULL REFERENCES wiki(id),
  article TEXT NOT NULL REFERENCES article(id),
  level TEXT NOT NULL CHECK(level IN ('','unsure','developing','confident')),
  PRIMARY KEY(owner,article)
);
