# Service IA - StageFlow AI

Micro-service d'analyse, développé avec **FastAPI (Python)**.
Responsable : Yasmin Souiki.

## Rôle dans l'architecture
- Reçoit le texte d'un CV et celui d'une offre
- Utilise Ollama local pour reconnaître les compétences et expériences par leur sens, pas seulement par des mots-clés
- Rassemble les rubriques répétées dans les CV à plusieurs colonnes et reconnaît notamment « stagiaire » comme preuve d'un stage réalisé, sans compter une simple recherche de stage
- Complète l'analyse des projets par un lexique informatique, vérifié uniquement dans la section projets; un critère Web ou Data exige des indices de ce domaine
- Vérifie chaque point attribué avec une citation exacte du CV
- Calcule un score indicatif (la décision finale reste au recruteur)
- Renvoie un résultat structuré en JSON : scores, compétences communes et manquantes, version du modèle
- Les analyses du parcours candidature sont persistées dans PostgreSQL; le backend Spring persiste aussi les résultats des CV importés librement

Le modèle par défaut est `llama3.2:3b`. Il doit être installé et le serveur Ollama doit être actif avant une analyse. Configurez `OLLAMA_MODEL`, `OLLAMA_BASE_URL` et `OLLAMA_TIMEOUT_SECONDS` dans `.env`; l'URL est limitée à une adresse locale pour que le contenu des CV ne soit pas envoyé à un service distant. Une absence d'Ollama est signalée par HTTP 503, sans repli silencieux vers le moteur lexical.

Sur la machine de développement, le benchmark local a observé environ 59 à 125 secondes par analyse; la durée varie selon le matériel et le nombre de critères à relancer. Le délai du backend Spring doit être supérieur au délai configuré pour Ollama.

## Informations techniques
| Élément | Valeur |
|---|---|
| Moteur sémantique | Ollama local (`llama3.2:3b`) |
| Langage | Python 3 |
| Framework | FastAPI |
| Port local | 8000 |
| Endpoint analyse | POST /api/v1/analyze |
| Données de test | CV et offres du dossier `data/` |

## Démarrage
```powershell
cd ..
.\\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\\.venv\Scripts\python.exe -m uvicorn main:app --app-dir ai-service --reload --port 8000
```

- Swagger : http://localhost:8000/docs
- OpenAPI : http://localhost:8000/openapi.json
- Contrôle santé : http://localhost:8000/health
- CORS autorisé : http://localhost:3000

Installer le modèle une fois avec `ollama pull llama3.2:3b`, puis vérifier sa présence avec `ollama list`.

Route nominale : `POST /api/v1/analyze`

Cas invalide : envoyer `"cv_text": "court"` pour obtenir `422 Unprocessable Entity`.
