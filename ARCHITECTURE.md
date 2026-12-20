# Architecture

## Runtime
- Next.js App Router renders public pages and the authenticated `/app` workspace.
- `middleware.ts` refreshes Supabase auth cookies and redirects unauthenticated `/app` requests.
- The server layout checks the session again; middleware is not the authorization boundary.
- `/api/data/*` verifies `auth.getUser()`, validates input against resource schemas, and always scopes queries to the verified `user.id`. PostgreSQL RLS independently enforces ownership.
- AI and PDF endpoints are server-only. The AI endpoint retrieves a bounded set of the current user's records before calling the configured provider.

## Data flow
React pages use a shared fetch hook and API routes. The API routes access the same PostgreSQL tables for every view. `tasks` is the sole source for the dashboard and table/board/calendar views; `assessments` is the source for grade analytics; `study_sessions` is the source for study-time analytics.

## Identity and tenancy
`auth.users.id` is the identity. `profiles.user_id` and every user-owned table's `user_id` map directly to it. RLS policies check `auth.uid() = user_id`. Composite foreign keys ensure linked records belong to the same user. User IDs are taken from the verified server session, never accepted as proof from the request body.

## AI context boundary
The AI route accepts intent and a message, not arbitrary database context. It queries the signed-in user's subjects/tasks/assessments/recent attempts/mistakes and sends only a bounded summary to the configured model. Model output is advisory. Grade computations remain deterministic in `src/lib/domain/grades.ts`.

## File handling
Past-paper PDFs are size- and MIME/signature-checked. They are stored in a private Supabase Storage bucket under a user-specific object path. Database rows store provenance and extraction state. The client never receives a service-role key or a public object URL.

## External requirements
Supabase project, database migration, private storage bucket, auth URL settings, and optional AI API key/model. The README contains exact setup steps and environment variables.


## Protected quiz answer keys

`quiz_questions` contains the answer key and is inaccessible to browser roles. `quiz_attempts` and `quiz_answers` are owner-readable but server-written. The server-only admin client (configured with `SUPABASE_SERVICE_ROLE_KEY`) is used only after a route verifies the current user session; every protected read/write includes the verified `user_id`. The same client maintains the AI usage ledger, which is also inaccessible to browser roles. The service key is never imported into client components.
