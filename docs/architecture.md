# Architecture de StageFlow AI

> **En bref :** StageFlow AI est une plateforme de stages. Un étudiant consulte des offres et envoie une candidature. Une entreprise suit les candidatures et peut demander à un service d’intelligence artificielle (IA) de comparer le CV à l’offre. Le résultat aide le recruteur, mais ne prend jamais la décision à sa place.

Ce document présente l’architecture visée, le parcours des utilisateurs et la manière dont les données sont enregistrées. Il distingue les éléments déjà présents dans le dépôt de ceux qui restent à développer.

## Fiche technique

| Élément | Spécification |
|---|---|
| Projet | StageFlow AI |
| Objet | Mise en relation d’étudiants et d’entreprises, gestion des candidatures et assistance au recrutement par IA |
| Interface utilisateur | React, adressé par défaut sur `http://localhost:5173` |
| API métier | Spring Boot, Java, adressé par défaut sur `http://localhost:8080` |
| Service IA | FastAPI, Python, adressé par défaut sur `http://localhost:8000` |
| Base de données | PostgreSQL 16 avec l’extension `pgvector` |
| Interface d’administration de la base | Adminer sur `http://localhost:8081` |
| Authentification | Jeton JWT transmis par le navigateur à l’API |
| Format d’échange | JSON sur les API REST |
| Stockage documentaire | Fichiers PDF externes à PostgreSQL ; métadonnées et texte extrait conservés en base |
| Déploiement local | Docker Compose |
| Source du schéma | `database/schema.sql` |
| Source des données de démonstration | `database/seed.sql` |

La fiche ci-dessus décrit l’architecture prévue. Dans l’état actuel du dépôt, Docker Compose démarre PostgreSQL avec `pgvector` et Adminer ; les applications React, Spring Boot et FastAPI restent à démarrer séparément ou à ajouter au déploiement.

## 1. Vue d’ensemble

### Les trois rôles

| Rôle | Ce qu’il peut faire dans la plateforme |
|---|---|
| **Étudiant** | Créer son profil, déposer un CV, consulter les offres et postuler. |
| **Entreprise / recruteur** | Publier des offres, consulter les candidatures et demander une analyse IA. |
| **Administrateur** | Gérer les comptes et modérer les offres. |

### Les composants

```mermaid
flowchart LR
    U["Étudiant, recruteur ou administrateur"] --> WEB["Application web<br/>React (navigateur)"]
    WEB -->|"API REST : JSON + jeton JWT"| API["API principale<br/>Spring Boot (Java)"]
    API -->|"Lecture et écriture"| DB[("PostgreSQL 16<br/>données métier")]
    API -->|"Texte du CV et de l’offre<br/>requête HTTP"| IA["Service d’analyse<br/>FastAPI (Python)"]
    IA -->|"Résultat structuré"| API
    API -->|"Chemin du fichier"| FILES[("Stockage des CV<br/>fichiers PDF")]
```

Le navigateur communique uniquement avec l’API Spring Boot. Cette API contrôle les demandes, applique les règles métier, lit et enregistre les données, puis appelle le service IA si nécessaire. Le service IA reçoit les textes utiles et renvoie une analyse ; il n’accède pas directement à PostgreSQL.

### À quoi servent les composants ?

| Composant | Responsabilité | Adresse locale prévue |
|---|---|---|
| **React** | Afficher les pages et envoyer les actions des utilisateurs à l’API. | `http://localhost:5173` |
| **Spring Boot** | Authentifier et autoriser les utilisateurs, appliquer les règles métier, orchestrer la base et l’IA. | `http://localhost:8080` |
| **FastAPI** | Comparer le texte du CV à celui de l’offre et produire un résultat structuré. | `http://localhost:8000` |
| **PostgreSQL** | Conserver les comptes, offres, candidatures, analyses et journaux. | `localhost:5432` |
| **Stockage de fichiers** | Conserver les PDF des CV. La base conserve leur chemin, pas leur contenu binaire. | À définir lors de l’implémentation |

> **État du dépôt :** la configuration Docker et le schéma PostgreSQL sont présents. React, Spring Boot et FastAPI sont les composants prévus par l’architecture ; ils ne sont pas démarrés par le `docker-compose.yml` actuel, qui lance PostgreSQL et Adminer.

## 2. Parcours des utilisateurs

### Un étudiant dépose une candidature

1. L’étudiant consulte les offres publiées dans l’application.
2. Il choisit une offre, son CV et, si nécessaire, écrit une lettre de motivation.
3. Le navigateur envoie la candidature à l’API Spring Boot.
4. L’API vérifie les règles : l’offre existe, le CV appartient à l’étudiant et celui-ci n’a pas déjà candidaté à cette offre.
5. Si les vérifications réussissent, l’API enregistre une ligne dans `applications`.
6. La candidature apparaît dans le suivi du recruteur.

### Un recruteur demande une analyse IA

```mermaid
sequenceDiagram
    actor RH as Recruteur
    participant WEB as React
    participant API as Spring Boot
    participant DB as PostgreSQL
    participant IA as FastAPI

    RH->>WEB: Demande l'analyse d'une candidature
    WEB->>API: POST /api/applications/{id}/analyze
    API->>API: Vérifie le rôle et l'accès à la candidature
    API->>DB: Lit le CV et l'offre associés
    API->>IA: Envoie le texte du CV et de l'offre
    IA->>IA: Compare les compétences et les critères
    IA-->>API: Renvoie score, détails et compétences
    API->>DB: Enregistre l'analyse et sa version
    API->>DB: Journalise l'action
    API-->>WEB: Renvoie le résultat
    WEB-->>RH: Affiche le score et les explications
```

L’appel à l’IA est prévu comme un appel **synchrone** : l’API attend le résultat et le renvoie à l’écran. Le délai maximal configuré dans l’exemple de configuration est de 10 secondes. Si l’appel échoue, l’application doit présenter une erreur compréhensible ; elle ne doit pas transformer un échec en score valide.

### Exemple de réponse IA

Le score est indicatif, sur 100. La grille d’exemple répartit les points ainsi : compétences (60), expérience (25), projets (10) et formation (5).

```json
{
  "score": 74,
  "detail": {
    "competences": 45,
    "experiences": 15,
    "projets": 9,
    "formation": 5
  },
  "competences_communes": ["Java", "SQL", "Git"],
  "competences_non_trouvees": ["Spring Boot"],
  "message": "Score indicatif : la décision finale appartient au recruteur"
}
```

Cet exemple explique le résultat de **74/100** utilisé dans les données de démonstration. Un score ne doit jamais accepter ou rejeter automatiquement une candidature : le recruteur reste responsable de sa décision.

## 3. Modèle de données

### 3.1 Diagramme Entités-Relations (ERD Mermaid)

```mermaid
erDiagram
    USERS ||--o{ CV_DOCUMENTS : "possède"
    USERS ||--o{ OFFERS : "publie"
    USERS ||--o{ APPLICATIONS : "dépose"
    OFFERS ||--o{ APPLICATIONS : "reçoit"
    CV_DOCUMENTS ||--o{ APPLICATIONS : "est utilisé pour"
    APPLICATIONS ||--o{ AI_ANALYSES : "est analysée par"
    USERS o|--o{ AI_ANALYSES : "demande"
    USERS o|--o{ AUDIT_LOGS : "génère"

    USERS {
        uuid id PK "Identifiant unique"
        varchar email UK "Adresse e-mail unique"
        varchar hashed_password "Mot de passe bcrypt"
        varchar role "STUDENT, COMPANY ou ADMIN"
        varchar full_name "Nom complet"
        varchar company_name "Nom de l'entreprise"
        varchar university "Université"
        varchar study_level "Niveau d'études"
        boolean is_active "Compte actif"
        timestamptz created_at "Date d'inscription"
        timestamptz updated_at "Dernière modification"
    }

    CV_DOCUMENTS {
        uuid id PK "Identifiant du CV"
        uuid student_id FK "Propriétaire étudiant"
        varchar file_name "Nom original"
        varchar file_path "Emplacement du fichier"
        int file_size_bytes "Taille en octets"
        varchar mime_type "Type MIME"
        text extracted_text "Texte extrait"
        timestamptz created_at "Date de dépôt"
        timestamptz updated_at "Dernière modification"
    }

    OFFERS {
        uuid id PK "Identifiant de l'offre"
        uuid company_id FK "Entreprise publiante"
        varchar title "Titre"
        text description "Description"
        varchar domain "Domaine"
        varchar location "Localisation"
        varchar duration "Durée"
        jsonb scoring_grid "Grille d'évaluation"
        varchar status "État de l'offre"
        timestamptz created_at "Date de création"
        timestamptz updated_at "Dernière modification"
    }

    APPLICATIONS {
        uuid id PK "Identifiant de la candidature"
        uuid offer_id FK "Offre concernée"
        uuid student_id FK "Étudiant candidat"
        uuid cv_id FK "CV utilisé"
        varchar status "État de la candidature"
        text cover_letter "Lettre de motivation"
        timestamptz created_at "Date de soumission"
        timestamptz updated_at "Dernière modification"
    }

    AI_ANALYSES {
        uuid id PK "Identifiant de l'analyse"
        uuid application_id FK "Candidature analysée"
        uuid requested_by FK "Recruteur demandeur"
        varchar model_version "Version du modèle IA"
        varchar status "PENDING, SUCCESS ou FAILED"
        smallint score_total "Score sur 100"
        smallint score_skills "Sous-score compétences"
        smallint score_experience "Sous-score expérience"
        smallint score_projects "Sous-score projets"
        smallint score_education "Sous-score formation"
        jsonb structured_output "Résultat structuré"
        int latency_ms "Temps d'inférence"
        text error_message "Message d'échec"
        timestamptz created_at "Date de l'analyse"
    }

    AUDIT_LOGS {
        uuid id PK "Identifiant du log"
        uuid user_id FK "Utilisateur déclencheur"
        varchar action_type "Type d'action"
        varchar entity_type "Type d'entité"
        uuid entity_id "Entité concernée"
        jsonb details "Informations complémentaires"
        timestamptz created_at "Horodatage"
    }
```

La relation entre les étudiants et les offres est de type plusieurs-à-plusieurs : un étudiant peut postuler à plusieurs offres, et une offre peut recevoir plusieurs candidatures. La table `applications` représente cette relation et contient aussi le statut, le CV utilisé et la lettre de motivation.

### 3.2 Dictionnaire des données détaillé

#### Table `users`

| Attribut | Type SQL | Nullable | Contraintes | Description |
|---|---|---|---|---|
| `id` | UUID | NON | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Identifiant unique du compte. |
| `email` | VARCHAR(255) | NON | UNIQUE | Adresse e-mail unique servant d’identifiant de connexion. |
| `hashed_password` | VARCHAR(255) | NON | - | Empreinte bcrypt du mot de passe. |
| `role` | VARCHAR(20) | NON | CHECK : `STUDENT`, `COMPANY`, `ADMIN` | Rôle et niveau d’habilitation. |
| `full_name` | VARCHAR(150) | NON | - | Nom complet de l’utilisateur. |
| `company_name` | VARCHAR(150) | OUI | Obligatoire si `role = COMPANY` | Nom de l’entreprise. |
| `university` | VARCHAR(150) | OUI | - | Université de l’étudiant. |
| `study_level` | VARCHAR(50) | OUI | - | Niveau d’études. |
| `is_active` | BOOLEAN | NON | DEFAULT TRUE | Indique si le compte est actif. |
| `created_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP | Date d’inscription. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP, trigger | Date de dernière modification. |

#### Table `cv_documents`

| Attribut | Type SQL | Nullable | Contraintes | Description |
|---|---|---|---|---|
| `id` | UUID | NON | PRIMARY KEY | Identifiant unique du CV. |
| `student_id` | UUID | NON | FOREIGN KEY vers `users.id`, ON DELETE CASCADE | Étudiant propriétaire du CV. |
| `file_name` | VARCHAR(255) | NON | - | Nom original du fichier PDF. |
| `file_path` | VARCHAR(500) | NON | - | Emplacement du fichier dans le stockage externe. |
| `file_size_bytes` | INTEGER | NON | CHECK (`file_size_bytes > 0`) | Taille du fichier en octets. |
| `mime_type` | VARCHAR(100) | NON | DEFAULT `application/pdf` | Type MIME du document. |
| `extracted_text` | TEXT | OUI | - | Texte extrait transmis au service IA. |
| `created_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP | Date de téléversement. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP, trigger | Date de dernière modification. |

#### Table `offers`

| Attribut | Type SQL | Nullable | Contraintes | Description |
|---|---|---|---|---|
| `id` | UUID | NON | PRIMARY KEY | Identifiant unique de l’offre. |
| `company_id` | UUID | NON | FOREIGN KEY vers `users.id`, ON DELETE CASCADE | Entreprise ayant publié l’offre. |
| `title` | VARCHAR(200) | NON | - | Titre du poste de stage. |
| `description` | TEXT | NON | - | Description détaillée de l’offre. |
| `domain` | VARCHAR(100) | OUI | - | Domaine fonctionnel ou technique. |
| `location` | VARCHAR(100) | OUI | - | Localisation du stage. |
| `duration` | VARCHAR(100) | OUI | - | Durée indiquée pour le stage. |
| `scoring_grid` | JSONB | NON | DEFAULT `{}` | Grille de notation et compétences demandées. |
| `status` | VARCHAR(20) | NON | CHECK : `DRAFT`, `PUBLISHED`, `CLOSED`, `REMOVED` | État de publication. |
| `created_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP | Date de création. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP, trigger | Date de modification. |

#### Table `applications`

| Attribut | Type SQL | Nullable | Contraintes | Description |
|---|---|---|---|---|
| `id` | UUID | NON | PRIMARY KEY | Identifiant unique de la candidature. |
| `offer_id` | UUID | NON | FOREIGN KEY vers `offers.id`, ON DELETE CASCADE | Offre visée. |
| `student_id` | UUID | NON | FOREIGN KEY vers `users.id`, ON DELETE CASCADE | Étudiant candidat. |
| `cv_id` | UUID | NON | FK composée `(cv_id, student_id)` vers `cv_documents(id, student_id)` | CV appartenant obligatoirement à l’étudiant. |
| `status` | VARCHAR(20) | NON | CHECK : `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `ACCEPTED`, `REJECTED` | État de la candidature. |
| `cover_letter` | TEXT | OUI | - | Lettre de motivation facultative. |
| `created_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP | Date de soumission. |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP, trigger | Date de modification. |

Contrainte supplémentaire : `UNIQUE (offer_id, student_id)` autorise une seule candidature par étudiant pour une offre donnée.

#### Table `ai_analyses`

| Attribut | Type SQL | Nullable | Contraintes | Description |
|---|---|---|---|---|
| `id` | UUID | NON | PRIMARY KEY | Identifiant unique de l’analyse. |
| `application_id` | UUID | NON | FOREIGN KEY vers `applications.id`, ON DELETE CASCADE | Candidature source analysée. |
| `requested_by` | UUID | OUI | FOREIGN KEY vers `users.id`, ON DELETE SET NULL | Recruteur ayant lancé l’analyse. |
| `model_version` | VARCHAR(50) | NON | - | Nom et version du modèle IA utilisé. |
| `status` | VARCHAR(20) | NON | CHECK : `PENDING`, `SUCCESS`, `FAILED` | État du traitement IA. |
| `score_total` | SMALLINT | OUI | CHECK entre 0 et 100 | Score global sur 100. |
| `score_skills` | SMALLINT | OUI | CHECK entre 0 et 60 | Sous-score des compétences. |
| `score_experience` | SMALLINT | OUI | CHECK entre 0 et 25 | Sous-score de l’expérience. |
| `score_projects` | SMALLINT | OUI | CHECK entre 0 et 10 | Sous-score des projets. |
| `score_education` | SMALLINT | OUI | CHECK entre 0 et 5 | Sous-score de la formation. |
| `structured_output` | JSONB | NON | - | Résultat JSON complet renvoyé par le modèle. |
| `latency_ms` | INTEGER | OUI | CHECK (`latency_ms >= 0`) | Durée d’inférence en millisecondes. |
| `error_message` | TEXT | OUI | - | Détail éventuel d’un échec. |
| `created_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP | Date d’exécution de l’analyse. |

Pour une analyse réussie, les cinq scores sont obligatoires et la somme des sous-scores doit être égale à `score_total`.

#### Table `audit_logs`

| Attribut | Type SQL | Nullable | Contraintes | Description |
|---|---|---|---|---|
| `id` | UUID | NON | PRIMARY KEY | Identifiant unique du log. |
| `user_id` | UUID | OUI | FOREIGN KEY vers `users.id`, ON DELETE SET NULL | Utilisateur ayant déclenché l’action. |
| `action_type` | VARCHAR(50) | NON | - | Type d’action : `LOGIN`, `APPLY`, `RUN_ANALYSIS`, `REMOVE_OFFER`. |
| `entity_type` | VARCHAR(50) | OUI | - | Type de ressource concernée. |
| `entity_id` | UUID | OUI | - | Identifiant de la ressource concernée. |
| `details` | JSONB | NON | DEFAULT `{}` | Informations contextuelles de l’action. |
| `created_at` | TIMESTAMP WITH TIME ZONE | NON | DEFAULT CURRENT_TIMESTAMP | Horodatage de l’action. |

### 3.3 Justification des choix techniques de modélisation

#### Utilisation de JSONB

Le type `JSONB` est utilisé pour `offers.scoring_grid` et `ai_analyses.structured_output`.

- `scoring_grid` conserve une grille flexible pouvant contenir le total, les critères, les poids et les compétences demandées.
- `structured_output` conserve la réponse complète et potentiellement évolutive du modèle IA.
- PostgreSQL permet d’interroger ces données avec des opérations JSON natives et des index GIN.
- Les données fréquemment filtrées ou contrôlées par les règles métier restent dans des colonnes SQL dédiées.

#### Politique d’intégrité référentielle

- `cv_documents.student_id` utilise `ON DELETE CASCADE` : supprimer un utilisateur étudiant supprime ses CV.
- `offers.company_id` utilise `ON DELETE CASCADE` : supprimer une entreprise supprime ses offres.
- `applications.offer_id` et `applications.student_id` utilisent `ON DELETE CASCADE` : supprimer une offre ou un étudiant supprime ses candidatures.
- `ai_analyses.application_id` utilise `ON DELETE CASCADE` : supprimer une candidature supprime ses analyses.
- `ai_analyses.requested_by` utilise `ON DELETE SET NULL` afin de conserver l’historique même si le recruteur est supprimé.
- `audit_logs.user_id` utilise `ON DELETE SET NULL` afin de conserver les actions dans le journal.
- La clé étrangère composée `(cv_id, student_id)` garantit qu’un étudiant ne peut joindre qu’un CV lui appartenant.
- `UNIQUE (offer_id, student_id)` interdit les candidatures en double pour la même offre.

#### Stratégie d’indexation

| Index | Objet | Justification |
|---|---|---|
| UNIQUE sur `users.email` | Recherche de compte | Contrainte d’unicité et accélération de la connexion. |
| `idx_cv_student_id` | `cv_documents(student_id)` | Recherche rapide des CV d’un étudiant. |
| `idx_offers_company_id` | `offers(company_id)` | Recherche des offres d’une entreprise. |
| `idx_offers_status` | `offers(status)` | Filtrage des offres publiées, fermées ou retirées. |
| `idx_offers_grid_gin` | `offers(scoring_grid)` | Interrogation GIN de la grille JSONB. |
| `idx_applications_offer` | `applications(offer_id)` | Compte et affichage des candidatures d’une offre. |
| `idx_applications_student` | `applications(student_id)` | Recherche des candidatures d’un étudiant. |
| `idx_analyses_application` | `ai_analyses(application_id)` | Recherche des analyses d’une candidature. |
| `idx_analyses_output_gin` | `ai_analyses(structured_output)` | Interrogation GIN du résultat JSONB. |
| `idx_audit_user_date` | `audit_logs(user_id, created_at DESC)` | Consultation chronologique des actions d’un utilisateur. |

### États enregistrés

| Donnée | Valeurs prévues dans le schéma |
|---|---|
| Rôle du compte | `STUDENT`, `COMPANY`, `ADMIN` |
| Statut d’une offre | `DRAFT`, `PUBLISHED`, `CLOSED`, `REMOVED` |
| Statut d’une candidature | `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `ACCEPTED`, `REJECTED` |
| Statut d’une analyse | `PENDING`, `SUCCESS`, `FAILED` |

### Détails utiles sur les analyses

Les colonnes `score_total`, `score_skills`, `score_experience`, `score_projects` et `score_education` permettent de filtrer et de trier les résultats. `structured_output` garde le détail JSON renvoyé par le service IA, par exemple les compétences communes et manquantes. `model_version` permet de savoir quelle version a produit le résultat ; `latency_ms` indique le temps d’analyse.

Pour une analyse réussie, le schéma impose les quatre sous-scores (compétences, expérience, projets et formation), contrôle leurs plafonds respectifs, puis vérifie que leur somme correspond au score total sur 100. Une analyse en échec peut ne pas avoir de score. Le résultat détaillé peut évoluer avec le modèle, d’où l’utilisation de JSONB pour conserver la réponse complète.

## 4. Règles de données et intégrité

- **Identifiants :** les tables utilisent des UUID comme clés primaires.
- **E-mail :** une contrainte `UNIQUE` empêche la création de deux comptes avec la même adresse.
- **Candidature unique :** `UNIQUE (offer_id, student_id)` interdit les doublons pour une même offre.
- **Propriété du CV :** la clé étrangère composée `(cv_id, student_id)` empêche de joindre à une candidature le CV d’un autre étudiant.
- **Suppression en cascade :** supprimer un compte supprime les CV, offres et candidatures qui en dépendent ; les analyses d’une candidature supprimée sont aussi supprimées.
- **Historique :** si l’utilisateur qui a demandé une analyse ou effectué une action est supprimé, `requested_by` ou `user_id` devient `NULL`, afin de préserver l’enregistrement.
- **Dates de modification :** `updated_at` est actualisé automatiquement pour les comptes, CV, offres et candidatures.
- **Index :** des index facilitent les recherches par propriétaire, offre, candidature et date. Des index GIN sont prévus sur les champs JSONB.

Les données principales sont réparties dans des tables liées plutôt que répétées. Les JSONB sont réservés aux données flexibles (grille d’évaluation et réponse IA) ; les informations que l’application doit rechercher ou contrôler régulièrement disposent de colonnes dédiées.

## 5. Fichiers, sécurité et confidentialité

- Les PDF sont enregistrés dans un stockage de fichiers. PostgreSQL conserve leur nom, leur chemin, leur taille et leur type MIME.
- Le texte extrait d’un CV est conservé dans `cv_documents.extracted_text` pour permettre l’analyse.
- Spring Boot est le point d’entrée des opérations métier. Il vérifie l’identité, le rôle et l’accès à une candidature avant de déclencher une analyse.
- Le navigateur utilise un jeton JWT pour appeler l’API. Les secrets et mots de passe ne doivent pas être placés dans le code source.
- Le fichier `.env` local contient les valeurs réelles et ne doit pas être partagé ni commité. `.env.example` sert de modèle avec des valeurs fictives.
- Les données de `database/seed.sql` sont des données de démonstration. Elles ne doivent pas être utilisées comme comptes ou données réels en production.

## 6. Exécution locale avec Docker

Le `docker-compose.yml` actuel lance deux services : PostgreSQL avec pgvector et Adminer, une interface web facultative pour consulter la base.

| Élément | Configuration |
|---|---|
| Image de base | `pgvector/pgvector:pg16` |
| Port PostgreSQL | `5432` par défaut |
| Port Adminer | `8081` par défaut |
| Volume de données | `stageflow_postgres_data` |
| Réseau Docker | `stageflow_network` |
| Initialisation | `database/schema.sql`, puis `database/seed.sql`, au premier démarrage sur un volume vide |
| Vérification de santé | `pg_isready` vérifie que PostgreSQL accepte les connexions |

Démarrage : `docker compose up -d`  
Vérification : `docker compose ps` (le service de base doit être `healthy`)  
Arrêt sans supprimer les données : `docker compose down`  
Réinitialisation complète : `docker compose down -v`, puis `docker compose up -d`

>  `docker compose down -v` supprime le volume de données de PostgreSQL. Les données qui ne sont pas sauvegardées seront perdues.

## 7. Glossaire

| Terme | Explication |
|---|---|
| **API REST** | Interface par laquelle le navigateur demande des opérations au serveur. |
| **JWT** | Jeton transmis après authentification pour prouver l’identité lors des appels à l’API. |
| **Clé primaire (PK)** | Identifiant unique d’une ligne dans une table. |
| **Clé étrangère (FK)** | Référence vers une ligne d’une autre table ; elle protège les relations entre données. |
| **JSONB** | Type PostgreSQL pour conserver et interroger des données JSON structurées. |
| **pgvector** | Extension PostgreSQL permettant de stocker et rechercher des vecteurs. Elle est activée dans le projet, mais aucun champ de vecteur n’est encore défini dans le schéma actuel. |
| **Analyse synchrone** | L’API attend la réponse du service IA avant de répondre au navigateur. |
| **Score indicatif** | Aide à la comparaison ; il ne remplace pas l’évaluation humaine. |

