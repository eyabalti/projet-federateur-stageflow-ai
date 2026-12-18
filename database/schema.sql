-- ==============================================================================
-- StageFlow AI — database/schema.sql (PostgreSQL 16 + pgvector)
-- 6 tables : users, cv_documents, offers, applications, ai_analyses, audit_logs
-- Exécuté automatiquement au 1er démarrage du conteneur (volume vide).
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS vector;   -- pgvector (utile dès la Séance 3+ : embeddings)

-- Horodatage automatique de updated_at -----------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 1. users : identité + rôle (STUDENT / COMPANY / ADMIN)
-- ------------------------------------------------------------------------------
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL
                    CHECK (role IN ('STUDENT', 'COMPANY', 'ADMIN')),
    full_name       VARCHAR(150) NOT NULL,
    company_name    VARCHAR(150),                 -- renseigné si role = COMPANY
    sector          VARCHAR(150),
    address         VARCHAR(255),
    phone           VARCHAR(50),
    description     TEXT,
    university      VARCHAR(150),                 -- renseigné si role = STUDENT
    study_level     VARCHAR(50),                  -- ex : '3ème année ingénieur'
    skills          TEXT,                         -- compétences déclarées par l'étudiant
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,   -- l'admin peut désactiver un compte
    is_approved     BOOLEAN      NOT NULL DEFAULT FALSE,  -- les comptes doivent être approuvés par l'admin
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_users_company_name CHECK (role <> 'COMPANY' OR company_name IS NOT NULL)
);

-- ------------------------------------------------------------------------------
-- 2. cv_documents : CV PDF déposé par l'étudiant (on stocke le CHEMIN, pas le binaire)
-- ------------------------------------------------------------------------------
CREATE TABLE cv_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name       VARCHAR(255) NOT NULL,
    file_path       VARCHAR(500) NOT NULL,
    file_size_bytes INTEGER      NOT NULL CHECK (file_size_bytes > 0),
    mime_type       VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    extracted_text  TEXT,                          -- texte extrait, envoyé au micro-service IA
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cv_id_student UNIQUE (id, student_id)   -- cible de la FK composite d'applications
);

-- ------------------------------------------------------------------------------
-- 3. offers : offre de stage publiée par une entreprise
-- ------------------------------------------------------------------------------
CREATE TABLE offers (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id   UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        VARCHAR(200) NOT NULL,
    description  TEXT         NOT NULL,
    domain       VARCHAR(100),
    location     VARCHAR(100),
    duration     VARCHAR(100),                     -- "durée à convenir", "3 mois"...
    scoring_grid JSONB        NOT NULL DEFAULT '{}'::jsonb,  -- grille d'évaluation de l'entreprise (60/25/10/5)
    status       VARCHAR(20)  NOT NULL DEFAULT 'PENDING_APPROVAL'
                 CHECK (status IN ('PENDING_APPROVAL', 'DRAFT', 'PUBLISHED', 'CLOSED', 'REJECTED', 'REMOVED')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 4. applications : candidature = (étudiant, offre, CV)
-- ------------------------------------------------------------------------------
CREATE TABLE applications (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id     UUID        NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
    student_id   UUID        NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
    cv_id        UUID,
    status       VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED'
                 CHECK (status IN ('SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED')),
    cover_letter TEXT,
    decision_message TEXT,
    cv_review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW'
                   CHECK (cv_review_status IN ('MISSING', 'PENDING_REVIEW', 'APPROPRIATE', 'INAPPROPRIATE')),
    cv_review_message TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_application_once UNIQUE (offer_id, student_id),   -- 1 candidature par étudiant et par offre
    -- FK composite : le CV utilisé DOIT appartenir à l'étudiant qui postule
    CONSTRAINT fk_application_cv FOREIGN KEY (cv_id, student_id)
        REFERENCES cv_documents (id, student_id)
);

-- ------------------------------------------------------------------------------
-- 5. ai_analyses : TRACE des analyses liées à une candidature ou importées librement
-- ------------------------------------------------------------------------------
CREATE TABLE ai_analyses (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id    UUID        REFERENCES applications(id) ON DELETE CASCADE,
    requested_by      UUID        REFERENCES users(id) ON DELETE SET NULL,  -- recruteur qui a lancé l'analyse
    model_version     VARCHAR(50) NOT NULL,                                  -- ex : 'stageflow-nlp-v0.1'
    status            VARCHAR(20) NOT NULL DEFAULT 'SUCCESS'
                      CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
    score_total       SMALLINT    CHECK (score_total      BETWEEN 0 AND 100),
    score_skills      SMALLINT    CHECK (score_skills     BETWEEN 0 AND 60),
    score_experience  SMALLINT    CHECK (score_experience BETWEEN 0 AND 25),
    score_projects    SMALLINT    CHECK (score_projects   BETWEEN 0 AND 10),
    score_education   SMALLINT    CHECK (score_education  BETWEEN 0 AND 5),
    structured_output JSONB       NOT NULL,        -- JSON brut renvoyé par FastAPI (compétences communes / manquantes...)
    latency_ms        INTEGER     CHECK (latency_ms >= 0),
    error_message     TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_success_has_complete_scores CHECK (
        status <> 'SUCCESS'
        OR (
            score_total IS NOT NULL
            AND score_skills IS NOT NULL
            AND score_experience IS NOT NULL
            AND score_projects IS NOT NULL
            AND score_education IS NOT NULL
        )
    ),
    CONSTRAINT ck_total_is_sum CHECK (
        status <> 'SUCCESS'
        OR score_total = score_skills + score_experience + score_projects + score_education)
);

-- ------------------------------------------------------------------------------
-- 6. audit_logs : journal des actions (connexion, candidature, analyse, modération)
-- ------------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        REFERENCES users(id) ON DELETE SET NULL,  -- on garde l'historique même si le compte disparaît
    action_type VARCHAR(50) NOT NULL,        -- LOGIN, APPLY, RUN_ANALYSIS, DEACTIVATE_USER, REMOVE_OFFER...
    entity_type VARCHAR(50),                 -- 'offer', 'application', 'user'...
    entity_id   UUID,
    details     JSONB       NOT NULL DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- Index (clés étrangères + recherches fréquentes)
-- ------------------------------------------------------------------------------
-- (users.email est déjà indexé par la contrainte UNIQUE)
CREATE INDEX idx_cv_student_id        ON cv_documents (student_id);
CREATE INDEX idx_offers_company_id    ON offers (company_id);
CREATE INDEX idx_offers_status        ON offers (status);
CREATE INDEX idx_offers_grid_gin      ON offers USING GIN (scoring_grid jsonb_path_ops);
CREATE INDEX idx_applications_offer   ON applications (offer_id);
CREATE INDEX idx_applications_student ON applications (student_id);
CREATE INDEX idx_analyses_application ON ai_analyses (application_id);
CREATE INDEX idx_analyses_requester ON ai_analyses (requested_by, created_at DESC);
CREATE INDEX idx_analyses_output_gin  ON ai_analyses USING GIN (structured_output jsonb_path_ops);
CREATE INDEX idx_audit_user_date      ON audit_logs (user_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- Triggers updated_at
-- ------------------------------------------------------------------------------
CREATE TRIGGER trg_users_updated        BEFORE UPDATE ON users        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_cv_updated           BEFORE UPDATE ON cv_documents FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_offers_updated       BEFORE UPDATE ON offers       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_applications_updated BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION set_updated_at();
