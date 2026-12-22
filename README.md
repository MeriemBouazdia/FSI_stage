# FSI_stage

## Architecture
- `backend/` : un seul serveur Express (`src/server.js` démarre `src/app.js`), une seule connexion PostgreSQL (`src/config/pool.cjs`), sessions par cookie, modules dans `src/modules/`.
- `frontend/admin`, `frontend/student`, `frontend/encadreur` : applications séparées.
- `frontend/responsable` : code source du tableau de bord, encore compilé avec `frontend/admin` (séparation à faire).
- `shared/` : client d'authentification commun.
- `database/` : SQL historique, **à ne pas exécuter** sur la base existante `gestion_stages`.
- `legacy/` : anciens fichiers non utilisés par le serveur, conservés.

## Installation (Windows, Node 22.12+)
```powershell
Copy-Item backend/.env.example backend/.env   # ou recopier votre ancien admin/backend/.env
npm run setup
npm run db:check    # lecture seule
npm run build
npm test
npm start
```
Si `UPLOAD_DIR` est un chemin absolu dans `.env`, vérifiez qu'il pointe toujours vers vos fichiers.

## Adresses
- Application : http://localhost:5000
- API : `/api/v1/...` (l'ancien `/api/...` reste actif)
- Swagger : http://localhost:5000/api-docs

## Frontends en développement (backend démarré)
`npm run dev` dans `frontend/admin`, `frontend/student` ou `frontend/encadreur`.
Admin et student utilisent un proxy Vite vers le port 5000. Encadreur s'utilise via le build servi par le backend.

## Production
`NODE_ENV=production`, `PUBLIC_ORIGIN=https://...`, `COOKIE_SECURE=true` derrière un proxy TLS. Les sessions sont en mémoire et perdues au redémarrage.
