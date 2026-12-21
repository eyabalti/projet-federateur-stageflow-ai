ALTER TABLE users
    ADD COLUMN IF NOT EXISTS skills TEXT;

ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS cv_review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW',
    ADD COLUMN IF NOT EXISTS cv_review_message TEXT;

UPDATE applications
SET cv_review_status = CASE WHEN cv_id IS NULL THEN 'MISSING' ELSE 'PENDING_REVIEW' END
WHERE cv_review_status = 'PENDING_REVIEW' AND cv_id IS NULL;

ALTER TABLE applications
    DROP CONSTRAINT IF EXISTS ck_applications_cv_review_status;

ALTER TABLE applications
    ADD CONSTRAINT ck_applications_cv_review_status
    CHECK (cv_review_status IN ('MISSING', 'PENDING_REVIEW', 'APPROPRIATE', 'INAPPROPRIATE'));

ALTER TABLE applications
    ALTER COLUMN cv_review_status SET NOT NULL;
