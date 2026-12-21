-- Allow analysis records for imported CVs that are not linked to applications.
ALTER TABLE ai_analyses
    ALTER COLUMN application_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_analyses_requester
    ON ai_analyses (requested_by, created_at DESC);
