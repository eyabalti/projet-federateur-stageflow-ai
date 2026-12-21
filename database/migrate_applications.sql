ALTER TABLE applications
    ALTER COLUMN cv_id DROP NOT NULL;

ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS cover_letter TEXT;
