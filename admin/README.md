# StagePro — Gestion universitaire des stages

Plateforme destinée aux étudiants, encadrants et à l'administration. Le rôle Entreprise et les pages de gestion des entreprises ont été retirés. Les offres restent administrées par l'université.

## Contenu du projet

- `frontend/` : React + Vite + Tailwind. Espace étudiant, espace encadrant et tableau de bord administrateur.
- `frontend/public/modeles/` : copies des formulaires Word transmis (convention, engagement Licence/Master, attestations Licence/Master).
- `database/schema.sql` : schéma PostgreSQL de référence (la base en production utilise le schéma entier décrit plus bas).
- `backend/` : API Express pour l'authentification et le dépôt/la validation des documents.

## Fonctionnalités ajoutées

### Espace étudiant
- Choix du niveau Licence ou Master à l'inscription.
- Espace « Mes documents à fournir » avec les modèles actifs publiés par l'administration.
- Téléchargement des modèles officiels Word disponibles.
- Dépôt de fichiers PDF/DOC/DOCX (10 Mo maximum).
- Suivi des statuts : en attente, accepté, à corriger.
- Le téléchargement d'un modèle n'enregistre aucun dépôt ni aucune validation.

### Espace administrateur
- Consultation de tous les documents déposés.
- Filtrage par statut.
- Validation ou demande de correction avec commentaire.
- Gestion des documents à fournir : publication, catégorie, caractère obligatoire, activation, remplacement du modèle PDF et suppression après désactivation.
- Gestion des listes officielles des étudiants par année académique : import Excel/CSV, prévisualisation des anomalies, confirmation Admin et conservation de l’historique.
- Contrôle du matricule et du nom à chaque dépôt étudiant, avec alertes Admin pour les absences ou incohérences.
- Les affectations ne sont pas gérées par l'administration dans cette interface ; les comptes Encadrant et les écrans de suivi existants sont conservés.

### Important concernant les formulaires
Les documents transmis sont copiés tels quels dans le dossier des modèles. Les pages d'évaluation et de présence sont intégrées dans les fichiers « Contrat d'engagement » fournis : le portail les regroupe donc dans un seul dépôt, pour éviter de demander trois fois le même document. Les modèles restent des documents à remplir et à faire signer/cacheter par les personnes concernées. Le dépôt en ligne ne remplace pas les signatures originales.

## Démarrer le frontend (mode démonstration)

```bash
cd frontend
npm install
npm run dev
```

Le mode démonstration des modules historiques est activé par défaut. Les données de démonstration sont en mémoire et sont réinitialisées au rechargement. Après avoir configuré PostgreSQL et le backend, créer `frontend/.env` à partir de `.env.example` et mettre `VITE_USE_REAL_AUTH_API=true` et `VITE_USE_REAL_DOCUMENT_API=true`. Ainsi, les comptes et les dépôts de documents utilisent PostgreSQL tandis que les modules historiques non encore raccordés (offres, candidatures, statistiques, encadrement) restent en mode démonstration.

Comptes de démonstration (mode mock : le mot de passe doit contenir au moins 6 caractères) :
- Étudiant : `amine@univ.dz` (Licence)
- Étudiant : `sara@univ.dz` (Master)
- Encadrant : `kaci@univ.dz`
- Administrateur : `admin@univ.dz`

## Configurer PostgreSQL et l'API

1. Créer une base PostgreSQL nommée `stagepro`.
2. Pour une base StagePro existante, conserver son schéma en place et appliquer, dans l'ordre, les migrations nécessaires. `003_document_number_integrity.sql` met à niveau la numérotation documentaire; `004_admin_required_documents.sql` ajoute le catalogue de modèles PDF; `005_official_student_lists.sql` ajoute l’historique des listes et les champs/alertes de vérification sans réécrire les comptes ni les relations étudiantes.
3. Copier `backend/.env.example` vers `backend/.env`, puis renseigner `DATABASE_URL` (nom d'utilisateur, mot de passe et base PostgreSQL) ainsi qu'une valeur longue et aléatoire pour `JWT_SECRET`.
4. Installer et lancer l'API :

```bash
cd backend
npm install
npm run dev
```

L'API expose `/api/health`, `/api/auth/register`, `/api/auth/login`, les routes `/api/documents` pour les dépôts d'étudiants, et :

- `GET /api/required-documents` : liste complète pour Admin, uniquement active pour étudiant.
- `POST /api/required-documents` : création Admin (`multipart/form-data`, champ PDF `file`, 10 Mo maximum).
- `PUT /api/required-documents/:id` et `DELETE /api/required-documents/:id` : modification et suppression Admin. Un document doit être désactivé avant suppression.
- `GET /api/required-documents/:id/file` : aperçu authentifié; ajouter `?download=true` pour télécharger. Admin peut accéder aux inactifs, les étudiants uniquement aux actifs.
- `GET /api/official-student-lists` et `POST /api/official-student-lists/import` : historique Admin et import en prévisualisation (`academicYear`, fichier `.xlsx` ou `.csv`, 5 Mo maximum).
- `GET /api/official-student-lists/:id`, `POST /api/official-student-lists/:id/confirm` et `DELETE /api/official-student-lists/:id` : détail, confirmation Admin et suppression des brouillons seulement. Une liste avec des lignes invalides ne peut pas être confirmée; une nouvelle confirmation remplace la liste courante de la même année sans effacer son historique.
- `GET /api/official-student-lists/alerts?status=open|reviewed|all` et `PATCH /api/official-student-lists/alerts/:id/review` : alertes de vérification et suivi de leur examen par l’Admin.
- `POST /api/documents` ajoute à la réponse le résultat de comparaison (`found`, `not_found` ou `mismatch`); les deux derniers créent une alerte, sans bloquer le dépôt du document.

Les téléchargements des modèles nécessitent une authentification et ne révèlent pas les chemins de stockage.

**État d'intégration :** le schéma PostgreSQL et les routes backend d'authentification/documents sont fournis et peuvent être activés séparément. Pour créer le premier compte administrateur ou encadrant, créer un compte étudiant puis modifier son rôle dans la table `users` avec une requête SQL. Les autres modules historiques (offres, candidatures, statistiques, encadrement) restent en mode démonstration.

### Compatibilité des schémas et numérotation documentaire

Le schéma PostgreSQL observé sur l'installation active utilise des identifiants entiers (`users.user_id`, `students.student_id`). Le fichier `database/schema.sql` décrit une variante antérieure avec des identifiants UUID (`users.id`, `student_profiles`) et ne doit pas être rejoué sur cette base existante. La migration documentaire `003_document_number_integrity.sql` est additive : elle conserve les numéros et distributions existants, enregistre l'année académique au moment de l'attribution et impose l'unicité du numéro ainsi que de la paire étudiant/année. Si une ancienne distribution ne peut pas être reliée à une année académique connue, la migration s'arrête explicitement au lieu d'inventer une valeur ; ces dossiers doivent être vérifiés avant de la relancer.

---
**Unified release:** The root README supersedes the historical standalone startup and authentication instructions in this module. Do not run historical SQL against your existing database.
