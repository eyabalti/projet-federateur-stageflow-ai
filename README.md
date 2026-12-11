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
ai-service/            PoC CLI, service IA, API FastAPI et benchmark
data/                  CV fictifs, offres et grilles d'évaluation
database/              schéma PostgreSQL, seed et données initiales
docs/                  architecture et rapport de benchmark IA
tests/                 tests unitaires et API
docker-compose.yml     PostgreSQL 16 + pgvector + Adminer
```

Le code React et Spring Boot décrit dans les documents d'architecture n'est pas
présent dans ce dépôt; le périmètre exécutable ici est le PoC IA et la base de données.

## Exécuter le PoC IA

Créer l'environnement et installer les dépendances figées :
```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-lock.txt
```

`requirements.txt` liste les dépendances directes; `requirements-lock.txt` fixe
aussi leurs dépendances transitives pour reproduire l'environnement.

Lancer l'analyse de référence de Yassine :
```powershell
.\.venv\Scripts\python.exe ai-service\poc_inference.py --cv "data\cv_01_yassine_benali.pdf" --offer "data\offre_01_java_abc_technologie.txt" --rubric "data\rubrics\offre_01_java.json" --candidate "Yassine Ben Ali" --title "Stage développeur Java"
```

Lancer l'API et ouvrir Swagger sur http://127.0.0.1:8000/docs :
```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir ai-service --reload
```

Exécuter les tests et régénérer le benchmark :
```powershell
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe ai-service\run_benchmark.py
```

Le benchmark signale les CV comme fictifs. Le score reste indicatif et ne remplace
pas une évaluation humaine.

## Git
Branches : `main` (stable) ← `develop` (intégration) ← `feature/*`. Commits : Conventional Commits (`feat:`, `fix:`, `docs:`).
