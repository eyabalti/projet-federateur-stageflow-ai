# Backend - StageFlow AI

API principale de la plateforme, développée avec **Spring Boot (Java)**.
Responsable : Roua Bayar.

## Rôle dans l'architecture
- Reçoit les requêtes REST du frontend React (JSON + JWT)
- Applique les règles métier (offres, candidatures, CV, rôles)
- Lit et écrit dans PostgreSQL (JPA / Hibernate), schéma défini dans `database/schema.sql`
- Appelle le micro-service IA (FastAPI) puis enregistre le résultat de l'analyse
- Architecture en couches : Contrôleur -> Service -> Repository

## Informations techniques
| Élément | Valeur |
|---|---|
| Langage | Java 17 ou 21 |
| Framework | Spring Boot |
| Port local | 8082 via `run-backend.ps1` (Spring Boot default : 8080) |
| Base de données | PostgreSQL 16 (voir `docker-compose.yml`) |

## Test de la Séance 4
```powershell
.\mvnw.cmd clean test
```

Depuis le dossier `backend`, lancez `.\run-backend.ps1` pour démarrer le backend avec la configuration du dépôt.
Swagger Spring Boot : http://localhost:8082/swagger-ui.html
Contrat OpenAPI : http://localhost:8082/v3/api-docs

CORS autorisé : http://localhost:3000

L'architecture en couches contient les contrôleurs, services, repositories, DTO et entités sous `src/main/java/com/stageflow`.
