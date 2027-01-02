-- Isolated organization-scoped historical research replay log.
-- Strictly separate from the immutable FlowOS V4 official prospective ledger.
CREATE TABLE IF NOT EXISTS prediction_research_history (
    history_id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    book TEXT NOT NULL,
    ticker TEXT NOT NULL,
    session_date TEXT NOT NULL,
    model_id TEXT NOT NULL,
    model_version TEXT NOT NULL,
    model_family TEXT NOT NULL,
    artifact_sha256 TEXT,
    dataset_id TEXT,
    benchmark_etf TEXT,
    target_definition TEXT,
    horizon_sessions INTEGER NOT NULL DEFAULT 20,
    research_probability REAL NOT NULL,
    raw_score REAL NOT NULL,
    response_json TEXT NOT NULL,
    created_at_utc TEXT NOT NULL,
    FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pred_history_org_created
    ON prediction_research_history(org_id, created_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_pred_history_org_ticker
    ON prediction_research_history(org_id, book, ticker);
