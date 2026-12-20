# Scholar OS — Project Blueprint

## Product
Scholar OS is a student-first academic operating system: one relational workspace for subjects, syllabus structure, tasks, assessments, study sessions, resources, learning attempts, mistakes, and context-aware AI assistance.

## Product principles
1. One source of truth: all views read and update the same user-owned PostgreSQL records.
2. Correctness before decoration: grades are deterministic; AI interprets verified records but does not invent results.
3. Privacy by default: Supabase Auth, server-side user verification, Row Level Security, private file storage, and no client-supplied identity as authorization.
4. Honest integrations: external services are marked as links or require explicit credentials; no fake sync.
5. Helpful empty states: a new account sees setup guidance instead of fabricated metrics.

## Initial technical decisions
- Next.js App Router + React + TypeScript.
- Supabase Auth/Postgres/Storage with RLS.
- API route handlers use the signed-in Supabase user and a resource allowlist.
- AI uses a server-only OpenAI-compatible endpoint and receives only the current user's bounded academic context.
- PDF uploads are private; extraction metadata and source provenance are stored in PostgreSQL.
- Tailwind CSS, Lucide, Framer Motion, and Recharts for UI primitives.

## Primary workflows
- Register → onboarding → create subjects → organize chapters/modules.
- Create task → see same record in table/board/calendar/dashboard.
- Record assessment → deterministic weighted/unweighted grade analytics.
- Start/finish study session → record persists and contributes to real analytics.
- Study module → generate/complete quiz → save attempt and mistakes → context-aware AI recommendation.
- Upload past paper → private storage → extract text → review provenance/status.

## Release boundary
The delivered project is a source package intended to be run against a Supabase project. It is not a hosted SaaS instance. Authentication, persistent storage, file storage, and AI calls require the external configuration documented in README.md.
