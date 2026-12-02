# StageFlow AI

Plateforme web qui centralise offres de stage et candidatures, avec un **score IA indicatif** de correspondance CV ↔ offre.

**Stack** : React · Spring Boot · FastAPI (micro-service IA) · PostgreSQL 16 + pgvector · Docker Compose

## Équipe
Eya Balti (Frontend) · Roua Bayar (Backend/BDD) · Yasmin Souiki (IA) · Azyz Ben Hamouda (Tests/Intégration/Doc)

## Démarrage rapide (base de données)
```bash
cp .env.example .env          # puis éditer POSTGRES_PASSWORD
docker compose up -d
docker compose ps             # statut "healthy" attendu
```
Adminer : http://localhost:8081 (Système : PostgreSQL · Serveur : `database` · identifiants du `.env`)

CLI :
```bash
docker exec -it stageflow_postgres psql -U stageflow -d stageflow_db -c "\dt"
```
Rejouer schema + seed : `docker compose down -v && docker compose up -d`

## Structure
```
database/schema.sql   tables + contraintes + index
database/seed.sql     données de test (4 users, 2 offres, 3 candidatures, 2 analyses IA)
data/                 CV fictifs + offres de test pour la Séance 3 (IA)
docs/architecture.md  
```

## Git
Branches : `main` (stable) ← `develop` (intégration) ← `feature/*`. Commits : Conventional Commits (`feat:`, `fix:`, `docs:`).
