-- ==============================================================================
-- StageFlow AI — database/seed.sql : données de test cohérentes (fictives)
-- Mot de passe de TOUS les comptes de démo : Password123!  (hash bcrypt)
-- ==============================================================================

INSERT INTO users (id, email, hashed_password, role, full_name, company_name, university, study_level, is_approved) VALUES
('11111111-1111-4111-8111-111111111111', 'amine.gharbi@stageflow.tn',  '$2a$10$EolNFmQWKWZNm4DI5.hma.s3BaWOil5XR.6XVcXc6/c.uEIGmlD2G', 'ADMIN',   'Amine Gharbi',    NULL,             NULL, NULL, TRUE),
('22222222-2222-4222-8222-222222222222', 'sana.bensalem@technova.tn',  '$2a$10$EolNFmQWKWZNm4DI5.hma.s3BaWOil5XR.6XVcXc6/c.uEIGmlD2G', 'COMPANY', 'Sana Ben Salem',  'TechNova Tunis', NULL, NULL, TRUE),
('33333333-3333-4333-8333-333333333333', 'yassine.benali@example.com', '$2a$10$EolNFmQWKWZNm4DI5.hma.s3BaWOil5XR.6XVcXc6/c.uEIGmlD2G', 'STUDENT', 'Yassine Ben Ali', NULL, 'Institut supérieur d''informatique', '3ème année ingénieur', TRUE),
('44444444-4444-4444-8444-444444444444', 'mariem.jlassi@example.com',  '$2a$10$EolNFmQWKWZNm4DI5.hma.s3BaWOil5XR.6XVcXc6/c.uEIGmlD2G', 'STUDENT', 'Mariem Jlassi',   NULL, 'Institut supérieur d''informatique', '3ème année ingénieur', TRUE);

INSERT INTO cv_documents (id, student_id, file_name, file_path, file_size_bytes, extracted_text) VALUES
('aaaaaaa1-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'cv_yassine_benali.pdf', 'data/cv_01_yassine_benali.pdf', 2679,
 'Yassine Ben Ali. Étudiant en ingénierie informatique. Compétences : Java, SQL, Git, HTML, CSS. Stage de 2 mois chez TechSolutions : application web, SQL, tests. Projets : gestion des commandes (Java, SQL), site web étudiants (HTML, CSS).'),
('aaaaaaa2-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'cv_mariem_jlassi.pdf', 'data/cv_02_mariem_jlassi.pdf', 2623,
 'Mariem Jlassi. Étudiante en ingénierie informatique. Compétences : Java, SQL, Spring Boot, HTML. Stage de 4 mois chez DataSoft : API REST Spring Boot, SQL, tests. Projet : plateforme de réservation (Java, Spring Boot, SQL).');

INSERT INTO offers (id, company_id, title, description, domain, location, duration, scoring_grid, status) VALUES
('bbbbbbb1-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
 'Stagiaire en développement Java',
 'Participer au développement d''applications web avec Java, SQL, Spring Boot et Git. Participation aux tests et à la correction des anomalies.',
 'Développement logiciel', 'Tunis', 'À convenir',
 '{"total":100,"criteres":{"competences":60,"experiences":25,"projets":10,"formation":5},"competences_demandees":{"Java":20,"SQL":15,"Spring Boot":15,"Git":10}}',
 'PUBLISHED'),
('bbbbbbb2-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222',
 'Stagiaire développeur web React',
 'Développer des interfaces web avec React, HTML, CSS et JavaScript, en équipe avec Git.',
 'Développement web', 'Tunis', '3 mois',
 '{"total":100,"criteres":{"competences":60,"experiences":25,"projets":10,"formation":5},"competences_demandees":{"React":25,"JavaScript":15,"HTML/CSS":10,"Git":10}}',
 'PUBLISHED');

INSERT INTO applications (id, offer_id, student_id, cv_id, status, cover_letter) VALUES
('ccccccc1-0000-4000-8000-000000000001', 'bbbbbbb1-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'aaaaaaa1-0000-4000-8000-000000000001', 'UNDER_REVIEW', 'Motivé par le développement Java.'),
('ccccccc2-0000-4000-8000-000000000002', 'bbbbbbb1-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'aaaaaaa2-0000-4000-8000-000000000002', 'SUBMITTED',   'Je souhaite mettre en pratique Spring Boot.'),
('ccccccc3-0000-4000-8000-000000000003', 'bbbbbbb2-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'aaaaaaa1-0000-4000-8000-000000000001', 'SUBMITTED',   NULL);

-- Score de Yassine Ben Ali = 74/100 (45 + 15 + 9 + 5) : repris de la grille du document "Offre, CV et grille d'évaluation"
INSERT INTO ai_analyses (id, application_id, requested_by, model_version, status,
                         score_total, score_skills, score_experience, score_projects, score_education,
                         structured_output, latency_ms) VALUES
('ddddddd1-0000-4000-8000-000000000001', 'ccccccc1-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'stageflow-nlp-v0.1', 'SUCCESS',
 74, 45, 15, 9, 5,
 '{"score":74,"detail":{"competences":45,"experiences":15,"projets":9,"formation":5},"competences_communes":["Java","SQL","Git"],"competences_non_trouvees":["Spring Boot"],"message":"Score indicatif : la décision finale appartient au recruteur"}',
 1840),
('ddddddd2-0000-4000-8000-000000000002', 'ccccccc2-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'stageflow-nlp-v0.1', 'SUCCESS',
 90, 50, 25, 10, 5,
 '{"score":90,"detail":{"competences":50,"experiences":25,"projets":10,"formation":5},"competences_communes":["Java","SQL","Spring Boot"],"competences_non_trouvees":["Git"],"message":"Score indicatif : la décision finale appartient au recruteur"}',
 2105);

INSERT INTO audit_logs (user_id, action_type, entity_type, entity_id, details) VALUES
('33333333-3333-4333-8333-333333333333', 'APPLY',        'application', 'ccccccc1-0000-4000-8000-000000000001', '{"offer":"Stagiaire en développement Java"}'),
('22222222-2222-4222-8222-222222222222', 'RUN_ANALYSIS', 'application', 'ccccccc1-0000-4000-8000-000000000001', '{"score":74,"latency_ms":1840}'),
('22222222-2222-4222-8222-222222222222', 'RUN_ANALYSIS', 'application', 'ccccccc2-0000-4000-8000-000000000002', '{"score":90,"latency_ms":2105}');
