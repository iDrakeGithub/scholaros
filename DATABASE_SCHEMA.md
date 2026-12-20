# Database Schema

The canonical schema is `supabase/migrations/202612200001_initial_schema.sql`.

## Core relational entities
- `profiles`, `workspaces`: account and academic workspace.
- `subjects` → `chapters` → `modules`: academic hierarchy.
- `tasks`: shared work records used by table, board, calendar, and dashboard.
- `assessments`: score, maximum score, weight, date, and assessment category.
- `study_sessions`: timestamped sessions linked to subject/module/task.
- `resources`, `goals`, `user_preferences`: learning links and personal configuration.
- `paper_documents`: private uploaded document provenance and extraction state.
- `quiz_questions`, `quiz_attempts`, `quiz_answers`, `mistake_records`: learning evidence and feedback loop.
- `ai_recommendations`, `notifications`, `ai_usage`, `audit_logs`: assistance and operational records.

## Integrity
Every user-owned table stores `user_id`. Composite foreign keys reference `(id, user_id)` so a row cannot link to another user's subject, module, task, or quiz. `auth.uid()` ownership policies guard reads/writes. Soft deletion uses `archived_at` for recoverable academic records.

## Grade policy
Only completed assessments with a valid score and positive maximum score contribute. A fully weighted set uses weighted average; a set with no weights uses simple average. A mixed weighted/unweighted set is explicitly labelled as incomplete and uses a simple average rather than silently mixing methodologies.
