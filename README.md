# Scholar OS

A student-first academic operating system built with Next.js, TypeScript, Supabase, and an optional OpenAI-compatible AI provider.

Scholar OS connects subjects, chapters, modules, tasks, assessments, study sessions, goals, resources, quiz attempts, mistakes, and uploaded past-paper documents. It is a source package, not a hosted backend. You must configure Supabase to enable real accounts and persistent data.

## 1. Prerequisites

- Node.js 20.9 or newer (Node 22 LTS recommended).
- npm 10 or newer.
- A Supabase project.
- Optional: an API key and model for an OpenAI-compatible chat-completions service.

## 2. Installation

```bash
npm install
cp .env.example .env.local
```

`package-lock.json` is not included in this source ZIP because the packaging environment could not reach the npm registry to resolve exact package versions. Run `npm install` once in a network-enabled environment; npm will generate the lockfile. Commit that generated lockfile before sharing a reproducible team build.

Edit `.env.local` and set the two public Supabase values. Also set `SUPABASE_SERVICE_ROLE_KEY` as a server-only secret to enable AI usage tracking and protected quiz operations:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
```

The anon/publishable key is intended for browser use. `SUPABASE_SERVICE_ROLE_KEY` is used only inside server-only modules for AI rate-limit bookkeeping and protected quiz question/score writes; it bypasses RLS and must never be exposed to the browser, committed, or prefixed with `NEXT_PUBLIC_`. Quiz questions have no browser-role access. Quiz attempt and answer history are readable by their owner but server-written, preventing direct score forgery through PostgREST.

## 3. Supabase project and database

1. Create a Supabase project.
2. Copy the project URL and anon key into `.env.local`. For AI and secure quiz features, also add the service-role key as a server-only variable; never prefix it with `NEXT_PUBLIC_`.
3. Apply `supabase/migrations/202612200001_initial_schema.sql` using the Supabase SQL Editor, or link the Supabase CLI and run `npx supabase db push`.
4. The migration creates the tables, indexes, profile/workspace bootstrap trigger, Row Level Security policies, private `paper-library` Storage bucket, and owner-only storage policies. Quiz question answer keys are protected by withholding authenticated SELECT access; the server-only service-role client retrieves them only after session verification and an explicit owner filter.
5. The migration assumes a current Supabase PostgreSQL release (PostgreSQL 15+) for column-targeted `ON DELETE SET NULL` constraints.
6. In Supabase Authentication → URL Configuration, set the Site URL to your deployed URL (or `http://localhost:3000` locally) and add the corresponding `/app` redirect URL.
7. Enable email signup. If email confirmation is enabled, users must confirm their email before the authenticated workspace opens.

The migration backfills profiles, workspaces, and preferences for accounts that existed before it was applied.

## 4. Storage

The migration creates a **private** bucket named `paper-library` with a 15 MiB limit and PDF-only MIME type. Objects are stored beneath a first-level folder matching the authenticated user's ID. The API checks ownership before issuing a 60-second signed download redirect.

To use a different bucket name, set `PAPER_STORAGE_BUCKET` to a bucket with the same private owner-folder policy. Keep the bucket private.

## 5. AI provider (optional)

Set the following server-only variables to enable the AI assistant, quiz generation, and past-paper question identification:

```env
AI_API_KEY=YOUR_PROVIDER_KEY
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=YOUR_MODEL_ID
```

`AI_BASE_URL` must expose an OpenAI-compatible `/chat/completions` endpoint. The AI endpoint sends the prompt and bounded, recent academic context belonging to the authenticated user to the configured external AI provider. Context includes preferences, subjects, tasks, assessments, goals, recent study sessions, quiz attempts, mistakes, and modules. Avoid entering sensitive personal information; AI output may be incorrect and should be checked. The current usage guard is 20 AI requests per user per minute (best-effort count/insert; use an atomic shared limiter before exposing a high-volume public deployment).

AI is optional. Without AI credentials, the app still provides non-AI subject/task/grade/timer functionality. AI usage tracking and secure quiz operations additionally require the server-only Supabase service-role key; the app returns a configuration message if it is absent.

## 6. Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/publishable key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for AI features and secure quiz records | Server-only key for protected quiz operations and AI usage tracking after server-side user verification. Never expose it to clients. |
| `AI_API_KEY` | No | Server-side AI provider key. |
| `AI_BASE_URL` | No | OpenAI-compatible API base URL; defaults to OpenAI. |
| `AI_MODEL` | No | Model ID used by AI features. |
| `PAPER_STORAGE_BUCKET` | No | Private paper storage bucket; defaults to `paper-library`. |
| `MAX_PAPER_SIZE_MB` | No | PDF upload limit, clamped to 1–15 MiB; defaults to 15. |
| `APP_URL` | No | Canonical application URL for deployment configuration/reference. |

Never prefix AI credentials or Supabase service-role credentials with `NEXT_PUBLIC_`. Keep `SUPABASE_SERVICE_ROLE_KEY` on the server only.

## 7. Local development

```bash
npm run dev
```

Open `http://localhost:3000`. Register, confirm your email if required, and complete onboarding. A new account starts with an empty dashboard; metrics are derived only from records you create.

## 8. Tests and production build

```bash
npm run verify
npm run typecheck
npm run lint
npm run build
```

`npm run verify` uses Node's built-in assertions plus the TypeScript compiler to check project invariants, source parsing, local import resolution, and deterministic grade calculations. The other commands require dependencies installed from npm.

## 9. Deployment (Vercel)

1. Push the project to a Git repository.
2. Import the repository into Vercel.
3. Set all required environment variables in Vercel Project Settings. Add the AI variables only if you want AI enabled.
4. Deploy using the default Next.js build settings.
5. Set the Supabase Auth Site URL and redirect allowlist to the production URL.
6. Confirm the migration and private storage bucket are present in the linked Supabase project.
7. Test with two separate accounts before inviting other users. Verify that neither account can read or link the other's records.

A ZIP does not host the database, storage, or AI provider. The Supabase and AI services remain separate external dependencies.

## 10. Feature matrix

| Feature | Status | Notes |
|---|---|---|
| Registration, login, logout, password reset | Implemented; requires Supabase | Recovery email redirects to a dedicated password-update page; email confirmation depends on Supabase auth settings. |
| User profiles and academic preferences | Implemented; requires Supabase | Profile bootstrap trigger and settings API. |
| RLS user isolation | Implemented in migration; runtime verification pending | Test with two real accounts before production. |
| Subjects and subject workspace | Implemented | Create, edit, archive, recover; chapters/modules/resources linked. |
| Chapters and modules | Implemented | Create, completion status, difficulty/confidence schema. |
| Tasks | Implemented | Same rows drive table, board, calendar, dashboard; edit and archive/restore supported. |
| Assessments and grade tracker | Implemented | Completed records only; deterministic weighted/simple averages. |
| Scenario and trend estimates | Implemented | Estimates show assumptions; historical trend requires 3+ completed results. |
| Study timer | Implemented | Active session persisted; finish duration calculated server-side. |
| Learning module list | Implemented | Syllabus module status saved. |
| AI quiz generation and saved attempts | Implemented; requires AI + server-only service key | Generated questions and score records are server-managed; browser roles cannot read answer keys or forge/update attempts; server evaluates answers and stores mistakes. |
| Mistake tracker | Implemented | Review/corrected status can be updated. |
| Past-paper PDF upload and private retrieval | Implemented; requires Supabase Storage | PDF text extraction with provenance. |
| Past-paper question identification | Implemented; requires AI | Extracted questions are review-required, with confidence/source metadata. OCR is not included. |
| AI tutor/planner/grade/progress modes | Implemented; requires AI | Uses bounded current-user records; suggestions do not automatically alter schedules. |
| Global search and command palette | Implemented | Searches subjects, tasks, and modules. |
| Notifications inbox and read state | Partially implemented | Inbox table/UI exists; outbound email/push delivery and automatic reminder scheduling are not configured. |
| Integrations: Google Classroom, Obsidian, ZNotes | Link support only | No synchronization or OAuth connection is claimed. |
| Dark theme, reduced motion, contrast settings | Implemented | Theme and accessibility preferences are persisted. |
| Teacher/guardian roles and sharing | Not implemented | Schema is user-owned and student-only in this release. |
| OCR for scanned PDFs | Not implemented | Scanned PDFs are flagged for manual review. |
| Data export and self-service account deletion | Not implemented | Requires an additional secure workflow. |
| Drag-and-drop scheduling and rich page/block editor | Not implemented | Core structured academic records are implemented; freeform Notion-style block editing is future work. |

## 11. Known limitations and safety notes

- The AI output can be incorrect; it is advisory and never used for grade arithmetic.
- AI context is bounded and limited to the signed-in user's records. The current limiter is best-effort and should be replaced by an atomic rate limiter before high-volume production use.
- PDF text extraction does not perform OCR. Scanned/image-only documents need external OCR or manual review.
- Question extraction is AI-assisted and flagged for review; always compare with the source PDF before accepting extracted questions.
- Teacher/guardian access, external platform synchronization, outbound notifications, self-service data export/deletion, and drag-and-drop scheduling are not implemented.
- Dependency installation and a production build must be run in an environment with npm registry access. See `TEST_REPORT.md` for the exact verification performed in the packaging environment.

## 12. Project structure

```text
src/
  app/              Next.js routes, pages, and API handlers
  components/       App shell and reusable UI components
  hooks/            Client data hooks
  lib/
    domain/         Deterministic grade/task calculations
    server/         Auth and AI provider services
    supabase/       Browser and server Supabase clients
    validation/     Zod resource schemas
supabase/
  migrations/       PostgreSQL schema, RLS, storage policies
scripts/            Static verification and domain tests
PROJECT_BLUEPRINT.md
IMPLEMENTATION_PLAN.md
PROGRESS.md
ARCHITECTURE.md
DATABASE_SCHEMA.md
DESIGN_SYSTEM.md
DECISIONS.md
TEST_REPORT.md
```
