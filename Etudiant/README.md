# FSI Stage — Student application

The Student application remains a separate frontend and API. It uses the Admin
application as the source of truth for authentication, roles, student data, and
the PostgreSQL database; it does not create user accounts or database tables.

## Local configuration

1. Configure and start the existing Admin API (normally on port `5000`).
2. Copy `backend/.env.example` to `backend/.env`. Set `ADMIN_API_URL`,
   `JWT_SECRET` (the same signing secret as the Admin API), and the same
   PostgreSQL connection settings used by Admin. Do not commit credentials.
3. Copy `frontend/.env.example` to `frontend/.env` if the defaults are not
   appropriate for your local ports.
4. In separate terminals, run `npm install` and `npm run dev` from both
   `backend/` and `frontend/`.

The Student API listens on port `5001` by default. It proxies authenticated
Admin API calls under `/api/admin/*` to the corresponding `/api/*` routes.
Student notifications are exposed by `GET /api/notifications`,
`PATCH /api/notifications/:notificationId/read`, and
`PATCH /api/notifications/read-all`; access is scoped to the user ID in the
Admin-signed bearer token.

The UI currently relies on existing Admin endpoints for `/auth/login`,
`/auth/me`, `/auth/profile`, `/required-documents`, `/documents`, and
`/operations/tracking` or `/supervision/mine`. The Admin backend must authorize
these routes and enforce ownership. No Admin code or database migration is
included in this project.

## Validation

Run `npm test` from `backend/` for the Student API proxy and notification
authorization tests. Run `npm run build` from `frontend/` for a production
build.

## Document withdrawal and signature integration requirements

The Student UI prepares but does not execute two operations that are not currently
available in the Student API:

- `POST /api/dossiers/request`
  - Authenticated student ownership is derived from the JWT.
  - The backend reserves one available `document_sheets` row atomically.
  - Response:
    `{"dossierId": 123, "dossierNumber": "...", "status": "distributed", "withdrawnAt": "..."}`
- `POST /api/dossiers/:dossierId/withdraw`
  - JSON body:
    `{"signatureData":"data:image/png;base64,..."}`
  - Validate that the dossier belongs to the authenticated student.
  - Validate the PNG data URL and expected maximum size.
  - Store the signature evidence server-side and create a
    `document_tracking` `signed` event.
  - Return the updated dossier after the transaction commits.

The existing Admin database structure is already sufficient for assignment
tracking through `document_sheets`, `document_distributions`, and
`document_tracking`. An integration must preserve:

- one unique document number per distribution;
- one distribution per student and academic year;
- immutable student/document-number/year relationships;
- `signature_status='signed'` and `signed_at` only after a server accepted the
  uploaded signature evidence;
- `document_sheets.status` synchronization with the distribution lifecycle.

The current signature pad produces a browser PNG stroke image. It is only a
receipt-confirmation interface and must not be described as a legally qualified
electronic signature until cryptographic signing or qualified-signature infrastructure
is implemented and verified by the backend.

## Student frontend architecture

- Entry point: `frontend/src/pages/main.jsx`
- Application shell and authentication state: `frontend/src/pages/App.jsx`
- Route selection: `frontend/src/routes/AppRoutes.jsx`
- Student shell: `frontend/src/pages/student/StudentDashboard.jsx`
- Student pages:
  - Dashboard
  - Documents
  - Document withdrawal
  - Signed-document upload
  - Tracking
  - Profile
- Shared Student components: `frontend/src/components/student/`
- Student styles: `frontend/src/styles/student*.css`
- Translations: `frontend/src/translations.js`
- API adapters: `frontend/src/api/` and `frontend/src/services/studentApi.js`

The existing Home and Login pages remain shared public pages. The Student area
uses the same existing Vite, React, and CSS architecture. Server-provided
notification titles and messages are intentionally not translated in the
frontend. The API should return localized content or a localization key plus
server-approved parameters.

## Current integration status

Available:

- Student login, profile, required documents, submissions, tracking, internships,
  and notification endpoints are called through the existing adapters.
- Notifications support read and mark-all-read operations.
- PDF downloads use the existing Admin-proxied document endpoint.

Not yet available:

- Dossier-number request.
- Document-withdrawal confirmation.
- Server-side signature evidence storage.
- Qualified electronic-signature validation.

The withdrawal service methods deliberately throw explicit “backend not
available” errors. They do not simulate success.

## API endpoint requirements

| Operation | Method and route | Required request | Required response |
| --- | --- | --- | --- |
| Request dossier number | `POST /api/dossiers/request` | JWT bearer token only | Dossier ID, dossier number, status, timestamp |
| Confirm withdrawal | `POST /api/dossiers/:dossierId/withdraw` | JWT plus `{ "signatureData": "data:image/png;base64,..."} ` | Updated dossier and signature evidence status |

The future implementation must verify that the authenticated user owns the
dossier, validate the PNG payload, prevent duplicate assignments, record events
in a transaction, and return authorization errors for ownership violations.

## Database dependencies

Future withdrawal integration depends on:

- `users`
- `students`
- `document_sheets`
- `document_distributions`
- `document_tracking`
- `notifications`
- `student_documents` for signed uploads

Required lifecycle invariants remain the existing Admin schema constraints:

- an available document number is reserved atomically;
- a student has at most one active numbered document per academic year;
- a document number, student, and academic year are immutable after assignment;
- `withdrawn_at`, `returned_at`, `signature_status`, and `signed_at` remain consistent;
- document-sheet status follows distributed and returned lifecycle states;
- document assignments and tracking events cannot be silently deleted.

## Run locally

Prerequisites: Node.js and the existing Admin API/PostgreSQL environment.

```powershell
cd C:\Users\bouaz\Desktop\Stage\Etudiant\frontend
npm install
npm run dev
```

The frontend normally uses `http://localhost:5173`.
Configure `frontend/.env` using `frontend/.env.example`.

To run the Student API:

```powershell
cd C:\Users\bouaz\Desktop\Stage\Etudiant\backend
npm install
npm test
npm start
```

## Build

```powershell
cd C:\Users\bouaz\Desktop\Stage\Etudiant\frontend
npm run build
npm run preview
```

---
**Unified release:** The root README supersedes the historical standalone startup and authentication instructions in this module. Do not run historical SQL against your existing database.
