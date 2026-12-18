# Frontend - StageFlow AI

Application web marketing réalisée avec **React** et **Vite**.

## Démarrage

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Le frontend est accessible sur `http://localhost:3000`.

## Configuration des API

`VITE_API_URL` définit l’adresse de base de l’API Spring Boot. Le client API partagé centralise les appels et les erreurs réseau; le laboratoire IA passe par Spring Boot, qui charge le CV PDF associé puis appelle FastAPI.

```env
VITE_API_URL=http://localhost:8082
```

## Structure

- `src/pages/Admin/` : tableaux de bord, utilisateurs et offres administrés
- `src/pages/Company*` : espace entreprise, offres, profil et laboratoire IA
- `src/pages/Student*` : espace étudiant, offres et candidatures
- `src/services/` : appels aux API Spring Boot et FastAPI
- `src/styles.css` : styles globaux et responsive
