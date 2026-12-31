-- Additive local commercial-inquiry schema; no payment or entitlement tables.
CREATE TABLE IF NOT EXISTS membership_inquiries (
    inquiry_id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL REFERENCES organizations(org_id) ON DELETE CASCADE,
    requested_by TEXT NOT NULL REFERENCES users(user_id),
    plan TEXT NOT NULL CHECK(plan IN ('professional','enterprise','custom')),
    cycle TEXT NOT NULL CHECK(cycle IN ('monthly','annual')),
    status TEXT NOT NULL CHECK(status IN ('submitted','reviewed','declined','withdrawn')),
    created_at_utc TEXT NOT NULL,
    updated_at_utc TEXT NOT NULL,
    resolved_by TEXT REFERENCES users(user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_open_inquiry_org ON membership_inquiries(org_id) WHERE status='submitted';
CREATE INDEX IF NOT EXISTS idx_inquiry_org_time ON membership_inquiries(org_id, created_at_utc DESC);
