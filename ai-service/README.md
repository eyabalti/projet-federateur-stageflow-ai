# Service IA - StageFlow AI

Micro-service d'analyse, développé avec **FastAPI (Python)**.
Responsable : Yasmin Souiki.

## Rôle dans l'architecture
- Reçoit le texte d'un CV et celui d'une offre
- Utilise Ollama (par défaut) ou Gemini pour reconnaître les compétences et expériences par leur sens, pas seulement par des mots-clés
- Rassemble les rubriques répétées dans les CV à plusieurs colonnes et reconnaît notamment « stagiaire » comme preuve d'un stage réalisé, sans compter une simple recherche de stage
- Complète l'analyse des projets par un lexique informatique, vérifié uniquement dans la section projets; un critère Web ou Data exige des indices de ce domaine
- Vérifie chaque point attribué avec une citation exacte du CV
- Calcule un score indicatif (la décision finale reste au recruteur)
- Renvoie un résultat structuré en JSON : scores, compétences communes et manquantes, version du modèle
- Les analyses du parcours candidature sont persistées dans PostgreSQL; le backend Spring persiste aussi les résultats des CV importés librement

Le modèle par défaut est `llama3.2:3b`. Il doit être installé et le serveur Ollama doit être actif avant une analyse. Configurez `OLLAMA_MODEL`, `OLLAMA_BASE_URL` et `OLLAMA_TIMEOUT_SECONDS` dans `.env`. En local, HTTP est accepté uniquement pour les hôtes locaux. En production, configurez une URL HTTPS vers un serveur Ollama que vous contrôlez; le texte des CV et des offres lui sera transmis pour l'inférence. Protégez ce serveur derrière HTTPS et configurez `OLLAMA_API_KEY` pour transmettre un jeton Bearer si votre point d'accès en exige un. Ne rendez pas une instance Ollama non authentifiée accessible publiquement. Dans Render, définissez ces variables dans les paramètres du service IA, puis définissez `AI_TIMEOUT_SECONDS` du backend à une valeur supérieure au délai d'inférence. Une absence d'Ollama est signalée par HTTP 503, sans repli silencieux vers le moteur lexical.

### Démo gratuite Gemini (données fictives uniquement)

Dans les variables d'environnement du service IA, définissez `AI_SEMANTIC_PROVIDER=gemini`, `GEMINI_API_KEY` (clé créée dans [Google AI Studio](https://aistudio.google.com/app/apikey)), et au besoin `GEMINI_MODEL=gemini-3.5-flash-lite` et `GEMINI_TIMEOUT_SECONDS=120`. Le modèle dispose d'un niveau gratuit, mais Google peut utiliser les données soumises pour améliorer ses produits : **n'envoyez jamais de CV réel, de données personnelles ou d'offre confidentielle**. Gemini n'accepte que les CV fictifs du dossier `data/`; le texte de l'offre et la grille peuvent être ceux d'une offre publiée sélectionnée dans le laboratoire. Ce texte d'offre est transmis à Google pour l'analyse : n'utilisez que des offres publiées et non confidentielles. Les candidatures réelles restent bloquées. Gardez `GEMINI_API_KEY` dans les secrets Render, jamais dans le dépôt.

Sur la machine de développement, le benchmark local a observé environ 59 à 125 secondes par analyse; la durée varie selon le matériel et le nombre de critères à relancer. Le délai du backend Spring doit être supérieur au délai configuré pour Ollama.

## Informations techniques
| Élément | Valeur |
|---|---|
| Moteur sémantique | Ollama (`llama3.2:3b` par défaut) ou Gemini démo fictive |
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
