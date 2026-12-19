# FSI_stage — Unified internship management
**One project · one public login · four role-based workspaces · existing PostgreSQL `gestion_stages`.**

## Quick start (Windows, Linux or macOS)
Requirements: Node.js 22.12+ (tested on 24.24.0), npm, access to your existing PostgreSQL server and the **existing** database `gestion_stages`. Do not run a database creation, schema, seed, or migration command.

1. Extract this archive. Open a terminal inside the extracted `FSI_stage` directory (the one containing this README and package.json).
2. Copy `admin/backend/.env.example` to `admin/backend/.env`. On PowerShell:
   ```powershell
   Copy-Item admin/backend/.env.example admin/backend/.env
   ```
   On Bash: `cp admin/backend/.env.example admin/backend/.env`.
3. Edit only this file. Enter the PostgreSQL host, port, username and **your existing password**. Keep `PGDATABASE=gestion_stages`. If you use DATABASE_URL instead, its database must also be gestion_stages. Do not upload your .env or expose PostgreSQL to the Internet.
4. Run:
   ```sh
   npm run setup
   npm run db:check
   npm run build
   npm test
   npm start
   ```
   If the read-only database check fails, correct the connection or ask the database owner to inspect the reported missing columns. Stop before executing any schema file.
5. Open **http://localhost:5000/**. Sign in through **http://localhost:5000/login**, using your existing account. Student registration is available at /register.

The app is served from a single origin. Do not separately start old backend or frontend servers for normal use. The archived starter is not part of the runtime. The included compiled builds are optional convenience; rebuilding is preferred following any source edits.

## Workspaces
| DB role | Dashboard | Scope |
|---|---|---|
| ADMIN | /admin/dashboard | User management, documents, sheets, official lists, transmissions, offers, applications and statistics |
| STUDENT | /student/dashboard | Own profile, documents, dossier tracking and notifications; links to offers/applications, reports and evaluation |
| SUPERVISOR | /encadreur/dashboard/ | Department/assigned students, projects, transmissions and follow-up; linked reporting/evaluation screens |
| RESPONSABLE | /responsable/dashboard | Coordination indicators, offer publication and application decisions; no Admin user or document privileges |

The French application role aliases (admin, etudiant, encadrant, responsable) are internal UI adapters; the database retains uppercase role values. No role selector is shown on login. Existing login aliases redirect to the central login. Student registration always creates STUDENT and requires a matricule and existing department. Admin provisions staff accounts, including Responsable.

## Architecture
- `admin/backend/src/server.js`: unified Express process and same-origin static hosting.
- `admin/backend/src/config/pool.cjs`: single PostgreSQL connection pool; database-name guard.
- `admin/backend/src/security/session.cjs`: opaque random cookie session (HttpOnly, SameSite=Lax), eight-hour expiry, database role and active-state verification on protected requests, logout/password-change revocation.
- `shared/auth-client.mjs`: one client session contract and canonical role redirections.
- `admin/frontend`: original Vite admin UI, public Home/login/register, shared auxiliary pages.
- `Etudiant/frontend`: original Vite student dashboard; FR/EN/AR translations, RTL, theme preserved.
- `Encadreur-New/frontend`: original Next.js pages, static export with /encadreur basePath.
- `Responsable/frontend/src`: new role-specific dashboard integrated in admin Vite bundle.
- `Etudiant/backend` and `Encadreur-New/backend`: original feature API routers/controllers imported by the unified server; legacy start commands delegate to it.
- `legacy/Etudiant-next-starter`: supplied unused Next.js starter (source preserved, not a second public home).
- `admin/database`, student SQL, supervisor SQL: original historical schema/migrations retained unchanged, **not executed**.

## Preservation and deployment
The attachment includes two incompatible historical base schemas. `Etudiant/backend/gestion_stages_final.sql` is the integer-ID contract used by the current code. `admin/database/schema.sql` uses UUIDs and different table/column names: **never apply it to the existing database**. The seven admin migrations and Encadreur extension are prerequisites only if independently verified to have been previously applied. No new migration was generated or run. The read-only checker checks required table/column names, role enum and user ID type; it does not prove all constraints/data states.

Keep `admin/backend/uploads` and the original `Etudiant/backend/uploads` together with your DB backup: existing file references depend on the storage directory. Do not publish these files directly. Uploaded PDFs/CVs/reports use authenticated download endpoints. No sample credentials are inserted into the actual database. Test fixtures exist only in the test process.

For development on your computer, the default host is loopback. For production, put the unified server behind a TLS reverse proxy, set NODE_ENV=production, PUBLIC_ORIGIN=https://your-domain and COOKIE_SECURE=true, configure the proxy appropriately, use a limited PostgreSQL application account, back up DB and file storage, and run a database-backed acceptance test. Current sessions are memory-backed and reset on server restart; use a secured shared session store before multi-instance deployment. Do not use the static export or Vite preview alone as a production server because the API and session checks must be present.

## Known limits
- The existing database/server credentials were not in the attachment. A real read-only connection check returned ECONNREFUSED here; SQL execution and end-to-end business transactions against your live database were not verified.
- The supplied schema supports a final grade and comments, not individual criterion scores or draft publication flags. The UI uses the existing grade model. No new columns were added.
- Autonomous student dossier reservation/signature and campaign management were mock/incomplete in the original. They remain admin-mediated or explicitly unavailable, respectively, rather than bypassing established rules or creating guessed tables.
- Companies must already exist in the database to publish an offer. Reports with more than one eligible internship require explicit selection in a future enhancement; we reject ambiguous uploads rather than attach to an arbitrary stage.
- Public login/registration and student labels are FR/EN/AR; supervisor nav now follows the common preference. Original Admin and detailed supervisor/auxiliary screens still have French/English-only strings. Full translation is a follow-up, not claimed here.
- Live security audit/penetration testing, PDF malware scanning, and load/stress testing remain deployment tasks.
- No public role selection and no fake mock data are enabled in production; do not run the synthetic fixture server on a production host.

## Verification
`npm test` runs Node HTTP integration tests for the real app with an in-memory query adapter, spreadsheet parser tests, and the original student proxy test. Tests do not access the real database. Check the PDF audit and `qa/results/` for exact results.
Optional UI smoke testing: after building, run `node admin/backend/tests/browser-fixture.mjs` in a separate terminal, install Python Playwright and its Chromium browser, then `python qa/browser_smoke.py`. This fixture binds to 127.0.0.1:5088 and uses only synthetic users; never expose it publicly.
