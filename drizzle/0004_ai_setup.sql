CREATE TABLE IF NOT EXISTS ai_setup_state (
  device TEXT PRIMARY KEY REFERENCES ai_device(id), seen INTEGER NOT NULL
);
