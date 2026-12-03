# Service IA - StageFlow AI

Micro-service d'analyse, développé avec **FastAPI (Python)**.
Responsable : Yasmin Souiki.

## Rôle dans l'architecture
- Reçoit depuis l'API Spring Boot le texte d'un CV et celui d'une offre
- Calcule un score de correspondance indicatif (la décision finale reste au recruteur)
- Renvoie un résultat structuré en JSON : scores, compétences communes et manquantes, version du modèle
- N'accède pas à la base de données : seule l'API Spring Boot enregistre les résultats

## Informations techniques
| Élément | Valeur |
|---|---|
| Langage | Python 3 |
| Framework | FastAPI |
| Port local | 8000 |
| Endpoint prévu | POST /predict |
| Données de test | CV et offres du dossier `data/` |

## À faire lors des prochaines séances
- [ ] Créer l'application FastAPI et l'endpoint `/health`
- [ ] Prototyper l'analyse CV / offre (Séance 3 : AI Engineering & PoC)
- [ ] Définir le format JSON de sortie (scores, version du modèle, latence)
- [ ] Tester sur les CV et offres de `data/`
- [ ] Exposer `POST /predict` pour le backend

## État
Branche initialisée, sans code pour le moment.
