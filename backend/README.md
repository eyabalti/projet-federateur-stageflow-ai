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
| Port local | 8080 |
| Base de données | PostgreSQL 16 (voir `docker-compose.yml`) |

## À faire lors des prochaines séances
- [ ] Générer le projet Spring Boot (Web, Data JPA, PostgreSQL, Validation, Security)
- [ ] Configurer la connexion à la base via les variables du `.env`
- [ ] Créer les entités JPA correspondant aux tables
- [ ] Authentification JWT (étudiant, entreprise, administrateur)
- [ ] Endpoints REST : offres, candidatures, CV
- [ ] Appel HTTP au service IA et enregistrement dans `ai_analyses`

## État
Branche initialisée, sans code pour le moment.
