-- Add approval and candidate-decision states to databases created before this workflow.
ALTER TABLE offers
    DROP CONSTRAINT IF EXISTS offers_status_check;

ALTER TABLE offers
    ADD CONSTRAINT offers_status_check
    CHECK (status IN ('PENDING_APPROVAL', 'DRAFT', 'PUBLISHED', 'CLOSED', 'REJECTED', 'REMOVED'));

ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS decision_message TEXT;

ALTER TABLE cv_documents
    ADD COLUMN IF NOT EXISTS file_name VARCHAR(255) NOT NULL DEFAULT 'cv.pdf',
    ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS mime_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf';
