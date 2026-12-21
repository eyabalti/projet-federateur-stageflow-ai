-- Ajoute l'approbation des comptes aux bases StageFlow deja initialisees.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS is_approved BOOLEAN;

UPDATE users
SET is_approved = TRUE
WHERE role = 'ADMIN';

UPDATE users
SET is_approved = TRUE
WHERE role IN ('STUDENT', 'COMPANY')
  AND is_active = TRUE;

ALTER TABLE users
    ALTER COLUMN is_approved SET DEFAULT FALSE,
    ALTER COLUMN is_approved SET NOT NULL;
