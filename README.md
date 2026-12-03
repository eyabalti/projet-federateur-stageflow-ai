# Frontend - StageFlow AI

Application web de la plateforme, développée avec **React** et **Vite**.
Responsable : Eya Balti.

## Rôle dans l'architecture
- Interface utilisateur pour les 3 profils : étudiant, entreprise, administrateur
- Appelle l'API Spring Boot (REST, JSON, jeton JWT)
- N'accède jamais directement à la base de données ni au service IA

## Informations techniques
| Élément | Valeur |
|---|---|
| Framework | React + Vite |
| Port local | 5173 |
| API appelée | http://localhost:8080/api (variable `VITE_API_URL`) |

## À faire lors des prochaines séances
- [ ] Initialiser le projet React avec Vite
- [ ] Mettre en place le routage et la structure des pages
- [ ] Pages publiques : liste et détail des offres
- [ ] Espace étudiant : profil, dépôt de CV, candidatures
- [ ] Espace entreprise : offres, candidatures, affichage du score IA
- [ ] Espace administrateur : gestion des comptes et modération
- [ ] Connexion à l'API (authentification JWT)

## État
Branche initialisée, sans code pour le moment.
