CREATE TABLE probe_job (
  run_id TEXT NOT NULL REFERENCES probe_run(id),
  job_id INTEGER NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending', 'failed', 'completed')),
  commits INTEGER NOT NULL DEFAULT 0 CHECK (commits BETWEEN 0 AND 1),
  PRIMARY KEY (run_id, job_id)
);
