# Engineering Decisions

| Decision | Rationale |
|---|---|
| Supabase Auth + Postgres + Storage | Matches requested stack and provides durable multi-user persistence and RLS. |
| Server-verified API routes for writes | User identity is derived from the authenticated session, not client input. |
| Table allowlist + Zod validation | Prevents arbitrary table access and rejects malformed/mass-assignment payloads. |
| Composite foreign keys with `user_id` | Prevents cross-tenant relationships, not just cross-tenant reads. |
| Shared task table | Table, Kanban, calendar, dashboard all reflect the same task records. |
| Deterministic grade utilities | LLMs are not trusted for arithmetic or grade predictions. |
| Optional OpenAI-compatible AI provider | The user can configure a provider/model without hardcoding secrets or forcing one vendor. |
| Private paper bucket | Academic documents are private by default; no public URL is generated. |
| PDF extraction is flagged for review | Parsing can be imperfect; extracted data must retain source and review state. |
| No demo academic data | Dashboard analytics derive only from real records; empty accounts get onboarding prompts. |
| Reduced initial release scope | Teacher/guardian collaboration, live external platform sync, notifications delivery, and scanned-PDF OCR remain explicit stretch/configuration work rather than being falsely represented as complete. |

- Quiz question rows and AI usage ledger are inaccessible to browser roles. Quiz answer/score records are server-written and owner-readable. The server uses a narrowly scoped server-only admin client after validating the user session, with explicit owner filters, preventing answer-key retrieval and direct score forgery.
