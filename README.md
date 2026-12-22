![CI StageFlow](https://github.com/eyabalti/projet-federateur-stageflow-ai/actions/workflows/ci.yml/badge.svg)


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

## Lancer toute l'application (Windows / PowerShell)

Ne remplacez pas votre fichier `.env` existant. Vérifiez que ses identifiants PostgreSQL sont cohérents entre `POSTGRES_PASSWORD`, `SPRING_DATASOURCE_PASSWORD` et `DATABASE_URL` et que `DATABASE_URL` utilise le port hôte `55432`. Configurez aussi un compte SMTP Ethereal valide pour recevoir les codes OTP.

Ouvrez quatre terminaux PowerShell dans VS Code :

1. **Base de données** (terminal 1) :
   ```powershell
   docker compose up -d database
   docker compose ps
   ```
   Attendez que PostgreSQL soit `healthy`. Les scripts `schema.sql` et `seed.sql` ne sont exécutés automatiquement qu'à la création initiale du volume.
   Pour une base déjà initialisée, appliquez une fois la migration du parcours candidature :
   ```powershell
   Get-Content .\database\migrate_application_workflow.sql | docker compose exec -T database psql -U stageflow -d stageflow_db
   ```
   Pour enregistrer aussi les analyses de CV importés librement, appliquez également :
   ```powershell
   Get-Content .\database\migrate_persist_free_analyses.sql | docker compose exec -T database psql -U stageflow -d stageflow_db
   ```

2. **Backend Spring Boot** (terminal 2) :
   ```powershell
   .\backend\run-backend.ps1
   ```
   Le backend écoute sur `http://localhost:8082`; sa documentation API est disponible à `http://localhost:8082/swagger-ui.html` et son contrat OpenAPI à `http://localhost:8082/v3/api-docs`.

**Avant le service IA**, installez et démarrez Ollama. Le modèle utilisé par défaut est `llama3.2:3b` :
```powershell
ollama pull llama3.2:3b
ollama list
```
Sur Windows, laissez l'application Ollama active; si le serveur n'est pas déjà démarré, lancez `ollama serve` dans un terminal séparé. Par défaut, les analyses locales utilisent Ollama local. Pour Render, l'IA doit pouvoir joindre un serveur Ollama séparé : définissez `OLLAMA_BASE_URL` en HTTPS et `OLLAMA_MODEL` dans les variables du service IA. Les textes des CV et des offres lui seront transmis; n'utilisez qu'un endpoint que vous contrôlez, protégé par HTTPS et, si nécessaire, `OLLAMA_API_KEY` (jeton Bearer). Configurez `AI_TIMEOUT_SECONDS` du backend à une valeur supérieure à `OLLAMA_TIMEOUT_SECONDS` (par exemple 300 pour un délai IA de 240 secondes). Sur cette machine, le benchmark des CV fictifs a pris environ 59 à 125 secondes par analyse; la durée dépend du matériel. Sans Ollama, une analyse renvoie une erreur explicite HTTP 503 au lieu d'utiliser silencieusement l'ancien moteur lexical.

Pour une démo gratuite sur Render avec Gemini, configurez sur le service IA `AI_SEMANTIC_PROVIDER=gemini` et `GEMINI_API_KEY` dans les secrets Render (créez la clé dans [Google AI Studio](https://aistudio.google.com/app/apikey)). Le modèle par défaut est `gemini-3.5-flash-lite`. Le niveau gratuit peut utiliser les données soumises pour améliorer les produits Google : StageFlow n'autorise donc que les CV fictifs fournis dans `data/`. Dans le laboratoire entreprise, choisissez « CV fictifs de démo » pour analyser un échantillon avec l'une de vos offres publiées; le texte de l'offre et la grille sont envoyés à Gemini. N'utilisez pas d'offre confidentielle et n'envoyez jamais de CV réel dans ce mode. Guide détaillé : [`ai-service/README.md`](./ai-service/README.md).

3. **Service IA** (terminal 3) :
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn main:app --app-dir ai-service --reload --port 8000
   ```
   Swagger du micro-service : `http://localhost:8000/docs`. Le service est appelé par Spring Boot; utilisez le Swagger Spring Boot pour démontrer les routes métier et la persistance.

4. **Frontend** (terminal 4) :
   ```powershell
   Set-Location .\frontend
   npm run dev
   ```
   Ouvrez `http://localhost:3000`. Copiez `frontend\.env.local.example` vers `frontend\.env.local`; vérifiez que `VITE_API_URL` cible `http://localhost:8082`.

### Tester l’analyse dans Swagger

**Tester directement le micro-service IA** sur `http://127.0.0.1:8000/docs` :

1. Ouvrez `POST /predict`, cliquez sur **Try it out**, puis envoyez ce JSON. Les chemins relatifs sont résolus depuis la racine `stageflow`, comme dans la commande de démarrage ci-dessus.
   ```json
   {
     "candidate_name": "Nour Ben Youssef",
     "offer_title": "Stage Data Python",
     "cv_path": "data/cv_06_nour_benyoussef.pdf",
     "offer_path": "data/offre_03_data_python.txt",
     "rubric_path": "data/rubrics/offre_03_data.json"
   }
   ```
2. Cliquez sur **Execute**. Le résultat attendu est `201`; le CV de démonstration obtient `0` pour l’expérience en entreprise et `5` pour le projet informatique/académique. Cette route lit des fichiers locaux et ne persiste pas l’analyse.
   Pour vérifier tous les critères à la fois, remplacez `cv_path` par `data/cv_demo_rubric_data_100.pdf`; ce CV est explicitement fictif et le résultat attendu est `100/100`.

**Lancer tous les cas de démonstration** dans ce même Swagger :

1. Exécutez `GET /tests` pour afficher les identifiants disponibles.
2. Exécutez `POST /tests/{test_id}/run` une fois par identifiant de la table. Cette route ne demande pas de corps JSON; saisissez uniquement `test_id`. Les succès renvoient `200` et enregistrent un JSON dans `results/`; le CV vide renvoie `422`, ce qui est le résultat négatif attendu.

| `test_id` | Score observé (variable selon le modèle) |
|---|---:|
| `cv-yassine-ben-ali` | 74/100 |
| `cv-mariem-jlassi` | 78/100 |
| `cv-omar-trabelsi` | 80/100 |
| `cv-ines-mansouri` | 95/100 |
| `cv-karim-dridi` | 77/100 |
| `cv-nour-ben-youssef` | 23/100 |
| `cv-inapproprie-test` | 0/100 |
| `cv-vide-test` | HTTP 422 |

**Tester l’application de bout en bout** sur `http://localhost:8082/swagger-ui.html` :

1. Ouvrez `POST /api/v1/analyze/cv`, cliquez sur **Try it out**, choisissez un PDF dans `cv`, puis renseignez `offerId` avec l’identifiant d’une offre publiée et `requestedBy` avec l’identifiant de l’entreprise propriétaire.
2. **Execute** envoie le PDF au backend Spring, qui appelle le micro-service IA sur le port 8000. La réponse `201` contient le score et les critères; le résultat complet est enregistré dans `ai_analyses`, même pour un CV importé sans candidature. Le PDF importé reste temporaire et n'est pas conservé. Pour enregistrer un test Swagger, utilisez ce endpoint Spring ou `POST /api/v1/analyze` avec l'identifiant d'une candidature. Le endpoint technique FastAPI `POST /predict` retourne seulement le résultat et ne le persiste pas.

### Parcours de test manuel

Les comptes et offres ci-dessous sont les données fictives de `database/seed.sql`. Mot de passe de démonstration : `Password123!`. La connexion demande un code OTP envoyé par e-mail; configurez Ethereal dans `.env` pour le récupérer.

1. **Entreprise** : connectez-vous sur `/login/entreprise` avec `sana.bensalem@technova.tn`; publiez une offre et vérifiez le message « en attente de validation ».
2. **Administration** : connectez-vous sur `/login/administrateur` avec `amine.gharbi@stageflow.tn`; ouvrez `/admin/offres`, validez l’offre et vérifiez qu’elle devient publiée (ou refusez-la pour tester l’autre état).
3. **Étudiant** : connectez-vous sur `/login/etudiant` avec `yassine.benali@example.com`; l’offre validée apparaît dans la liste. Postulez en joignant un CV PDF (maximum 10 Mo), puis vérifiez son statut dans Mes candidatures.
4. **Candidature et IA** : revenez dans l’espace entreprise, ouvrez les candidatures, consultez le CV PDF, puis lancez son analyse depuis le laboratoire IA. Le CV sélectionné est chargé automatiquement et le résultat complet (scores, critères, preuves, version du modèle et latence) est enregistré côté serveur. Les CV importés librement produisent aussi un résultat enregistré et apparaissent dans l'historique; leur fichier PDF temporaire est supprimé après l'analyse.
5. **Décision de recrutement** : présélectionnez, acceptez ou refusez un candidat. Pour un refus, saisissez un motif; vérifiez que le statut et le message s’affichent dans l’espace étudiant. Le score IA n’accepte ni ne refuse automatiquement un candidat.
6. **Notifications** : vérifiez la notification d’offre à valider dans l’espace admin et les mises à jour de statut dans le suivi des candidatures.

Si une page affiche `Failed to fetch`, vérifiez que le backend tourne sur 8082 et que `frontend\.env` cible bien ce port. Si l’analyse échoue, vérifiez que FastAPI tourne sur 8000, que le fichier PDF est lisible et consultez les logs du backend et du service IA. Les métriques peuvent rester vides en l'absence de données de test.

### Tests automatisés

Depuis la racine `stageflow` :
```powershell
Push-Location .\frontend
npm run build
Pop-Location

.\backend\mvnw.cmd -f .\backend\pom.xml test
.\.venv\Scripts\python.exe -m pytest
```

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

Le frontend React est dans `frontend/` et le backend Spring Boot est dans `backend/`.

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

### Démonstration Backend Séance 4

1. Démarrer PostgreSQL : `docker compose up -d`
2. Créer `.env` depuis `.env.example`
3. Démarrer le micro-service IA sur le port 8000, puis Spring Boot sur le port 8082.
4. Ouvrir le Swagger du backend Spring Boot : http://localhost:8082/swagger-ui.html
5. Tester `POST /api/v1/analyze` avec l’identifiant d’une candidature seed et l’identifiant de l’entreprise :
```json
{
  "applicationId": "ccccccc1-0000-4000-8000-000000000001",
  "requestedBy": "22222222-2222-4222-8222-222222222222"
}
```
Le résultat attendu est `201 Created`. Vérifier la nouvelle ligne dans `ai_analyses` via Adminer ou PostgreSQL.

Test robuste : envoyer `applicationId` à `null` en conservant `requestedBy`. Swagger doit retourner `422 Unprocessable Entity` sans arrêter le serveur.

Exécuter les tests et régénérer le benchmark :
```powershell
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe ai-service\run_benchmark.py
```

Le benchmark signale les CV comme fictifs. Le score reste indicatif et ne remplace
pas une évaluation humaine.

## Git
Branches : `main` (stable) ← `develop` (intégration) ← `feature/*`. Commits : Conventional Commits (`feat:`, `fix:`, `docs:`).
