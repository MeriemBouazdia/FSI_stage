# Gestion des Stages - Encadreur Interface

## Prerequisites
- Node.js and npm
- PostgreSQL
- Existing shared `users`, `students`, `supervisors`, `departments`, `applications`, and `internships` tables

## Backend
1. Copy `backend/.env.example` to `backend/.env`.
2. Set PostgreSQL and JWT values.
3. Open CMD in `Encadreur-New/backend`:
   ```cmd
   npm install
   npm run migrate
   npm run dev
   ```
4. Backend: `http://localhost:5000`

The migration creates `projects`, `student_projects`, `transmissions`, and `transmission_students`. It does not drop existing tables.

## Frontend
1. Copy `frontend/.env.example` to `frontend/.env.local`.
2. Open a second CMD in `Encadreur-New/frontend`:
   ```cmd
   npm install
   npm run dev
   ```
3. Frontend: `http://localhost:3000`

## Demo account
A registration endpoint is available for creating Encadreur accounts. A verification account was created during testing:
- Email: `demo.encadreur4@example.com`
- Password: `Encadreur123!`

## API routes
All Encadreur routes require `Authorization: Bearer <JWT>`.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Supervisor login |
| POST | `/api/auth/register` | Create an Encadreur account |
| GET | `/api/auth/me` | Return authenticated user |
| GET | `/api/encadreur/dashboard` | Supervisor statistics |
| GET | `/api/encadreur/students` | Search supervised students |
| GET | `/api/encadreur/projects` | Supervised projects |
| POST | `/api/encadreur/transmissions` | Send `{ "studentIds": [2, 5] }` |
| GET | `/api/encadreur/transmissions` | Transmission history |
| GET | `/api/encadreur/follow-up` | Supervision and internship tracking |

## Transmission testing
1. Register or log in.
2. Call `GET /api/encadreur/students` to obtain valid student IDs.
3. Call `POST /api/encadreur/transmissions`.
4. Call `GET /api/encadreur/transmissions`.

The backend uses a PostgreSQL transaction to create the transmission and insert unique selected students. Foreign keys connect transmissions to supervisors and students.

---
**Unified release:** The root README supersedes the historical standalone startup and authentication instructions in this module. Do not run historical SQL against your existing database.
