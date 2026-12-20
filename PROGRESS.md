# Progress

## Completed phases
- Phase 0: product blueprint, architecture, schema documentation, design system, plan, and decision log.
- Phase 1: project foundation and application structure.
- Phase 2: Supabase auth/session flow, RLS schema, user-scoped API design.
- Phase 3–7: core academic workflows and UI source implementation.
- Phase 8: custom static verification and deterministic domain tests; dependency installation/build validation blocked by unavailable npm registry in this environment.
- Phase 9: setup docs, feature matrix, release notes, ZIP creation and archive verification (final archive check recorded below).

## Current phase
Delivery / final verification.

## Files created or modified
See project tree in README.md and files under `src/`, `supabase/`, `scripts/`, and root docs.

## Features implemented in source
- Supabase registration/login/logout, session refresh, protected app layout.
- RLS schema for user isolation and related academic data.
- User-scoped resource API with validation and soft deletion.
- Subject/chapter/module hierarchy, resources and goals.
- Tasks with table/board/calendar views on one backing table.
- Assessments and deterministic grade summary/scenario calculations.
- Dashboard from real records, study timer with server-timestamped session finish.
- Learning module list, AI quiz generation, quiz attempt storage, mistake records.
- Private PDF upload, text extraction, provenance and review-needed status.
- Context-bounded AI assistant endpoint with graceful no-key state and server-only usage ledger.
- Quiz answer keys and score writes protected from direct browser access; server-only service client enforces owner filters.
- Search, command palette, settings, onboarding, responsive navigation and reduced motion.

## Tests completed
- Project file/config/schema/API invariants via `npm run verify` (Node built-in runner).
- Grade arithmetic test cases via same verifier.
- Local import resolution, TypeScript/TSX syntax parsing, and file layout checks via `npm run verify`.
- Grade calculation unit-style assertions via the custom verifier.
- Release ZIP integrity verified with `unzip -t`; no credentials, dependency cache, or build cache included.

## Known issues / limits
- `npm install` could not be completed because registry access timed out. `npm run lint` and `npm run build` were attempted but are blocked because the Next.js executable is not installed; no production build is claimed. The semantic TypeScript check is also blocked by missing dependency/type packages.
- Supabase credentials were not provided; live auth, RLS execution, storage upload, and database persistence require a configured Supabase project.
- AI credentials/model were not provided; live AI generation is unavailable until configured.
- OCR for image-only/scanned PDFs is not included; extraction status will require manual review when text cannot be extracted.
- Teacher/parent roles, external platform synchronization, outbound notifications, and full account data export/deletion workflows remain incomplete.

## Outstanding work
- Configure environment variables and execute migration against a Supabase project.
- Install dependencies in an environment with npm registry access; run `npm run typecheck`, `npm run lint`, `npm run build`.
- Configure auth redirect URLs and create private storage bucket.
- Test with two real accounts to validate RLS and composite relation constraints.
- Add automated browser-level workflow tests and OCR if needed.

## Exact next actions
1. Follow README.md setup steps.
2. In a network-enabled environment, run `npm install` to create `package-lock.json`; then run lint, typecheck, and production build.
3. Apply the Supabase migration and confirm the private bucket policies.
4. Configure the AI provider if desired.
5. Run functional acceptance tests against two accounts.
