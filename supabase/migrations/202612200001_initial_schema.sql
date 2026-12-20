-- Scholar OS initial schema. Execute via Supabase CLI or SQL editor.
-- Every academic record is user-owned and protected by RLS. Composite foreign
-- keys enforce that linked entities have the same user_id.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  timezone text not null default 'Asia/Dhaka',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default 'My Academic Workspace',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  academic_level text,
  exam_board text,
  academic_year text,
  term_name text,
  preferred_study_minutes integer not null default 25 check (preferred_study_minutes between 5 and 180),
  daily_available_minutes integer check (daily_available_minutes between 0 and 1440),
  study_days text[] not null default array['Monday','Tuesday','Wednesday','Thursday','Friday']::text[],
  grading_scale jsonb not null default '[]'::jsonb,
  theme text not null default 'system' check (theme in ('light','dark','system')),
  accent_color text not null default '#A83232',
  font_scale numeric(3,2) not null default 1.00 check (font_scale between 0.8 and 1.5),
  reduced_motion boolean not null default false,
  high_contrast boolean not null default false,
  notification_preferences jsonb not null default '{}'::jsonb,
  integrations jsonb not null default '{}'::jsonb,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid,
  name text not null check (char_length(name) between 1 and 100),
  code text,
  color text not null default '#A83232',
  icon text not null default 'book-open',
  exam_board text,
  syllabus text,
  target_grade text,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (workspace_id, user_id) references public.workspaces(id, user_id) on delete cascade
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null,
  title text not null check (char_length(title) between 1 and 160),
  description text,
  order_index integer not null default 0,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete cascade
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null,
  chapter_id uuid not null,
  title text not null check (char_length(title) between 1 and 160),
  summary text,
  content jsonb not null default '{}'::jsonb,
  notes text,
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  confidence integer check (confidence between 1 and 5),
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed')),
  completed_at timestamptz,
  order_index integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete cascade,
  foreign key (chapter_id, user_id) references public.chapters(id, user_id) on delete cascade
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  chapter_id uuid,
  module_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  due_at timestamptz,
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed','archived')),
  estimated_minutes integer check (estimated_minutes between 1 and 10080),
  actual_minutes integer check (actual_minutes between 0 and 10080),
  tags text[] not null default '{}',
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (chapter_id, user_id) references public.chapters(id, user_id) on delete set null (chapter_id),
  foreign key (module_id, user_id) references public.modules(id, user_id) on delete set null (module_id)
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  assessment_type text not null default 'exam' check (assessment_type in ('exam','quiz','assignment','coursework','mock','other')),
  assessment_date date,
  score numeric(10,2) check (score >= 0),
  max_score numeric(10,2) check (max_score > 0),
  weight numeric(8,3) check (weight >= 0),
  completed boolean not null default false,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete cascade,
  check (score is null or max_score is null or score <= max_score)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  module_id uuid,
  task_id uuid,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes integer check (duration_minutes between 1 and 1440),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (module_id, user_id) references public.modules(id, user_id) on delete set null (module_id),
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete set null (task_id),
  check ((ended_at is null and duration_minutes is null) or (ended_at is not null and duration_minutes is not null))
);
create unique index if not exists one_active_session_per_user on public.study_sessions(user_id) where ended_at is null;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  chapter_id uuid,
  module_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  url text not null,
  resource_type text not null default 'link' check (resource_type in ('link','video','document','notes','past_paper','other')),
  description text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (chapter_id, user_id) references public.chapters(id, user_id) on delete set null (chapter_id),
  foreign key (module_id, user_id) references public.modules(id, user_id) on delete set null (module_id)
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  target_date date,
  target_value numeric(12,2),
  current_value numeric(12,2) not null default 0,
  unit text,
  status text not null default 'active' check (status in ('active','completed','paused','archived')),
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id)
);

create table if not exists public.paper_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  original_name text not null,
  storage_path text not null,
  mime_type text not null default 'application/pdf',
  file_size_bytes bigint not null check (file_size_bytes > 0),
  page_count integer,
  exam_board text,
  exam_year integer,
  paper_identifier text,
  extraction_status text not null default 'uploaded' check (extraction_status in ('uploaded','extracting','review_required','complete','failed')),
  extracted_text text,
  extraction_error text,
  metadata jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id)
);

create table if not exists public.extracted_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  paper_document_id uuid not null,
  subject_id uuid,
  question_number text,
  question_text text not null,
  topic text,
  marks numeric(8,2) check (marks >= 0),
  source_page integer check (source_page > 0),
  extraction_confidence numeric(4,3) check (extraction_confidence between 0 and 1),
  extraction_status text not null default 'review_required' check (extraction_status in ('review_required','accepted','rejected')),
  source_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (paper_document_id, user_id) references public.paper_documents(id, user_id) on delete cascade,
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id)
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  module_id uuid,
  paper_document_id uuid,
  question_text text not null,
  question_type text not null default 'multiple_choice' check (question_type in ('multiple_choice','short_answer','true_false')),
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb not null,
  explanation text,
  topic text,
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  source_metadata jsonb not null default '{}'::jsonb,
  extraction_confidence numeric(4,3) check (extraction_confidence between 0 and 1),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (module_id, user_id) references public.modules(id, user_id) on delete set null (module_id),
  foreign key (paper_document_id, user_id) references public.paper_documents(id, user_id) on delete set null (paper_document_id)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid,
  module_id uuid,
  title text not null,
  total_questions integer not null check (total_questions > 0),
  correct_answers integer not null check (correct_answers between 0 and total_questions),
  score_percent numeric(6,2) not null check (score_percent between 0 and 100),
  difficulty text,
  duration_seconds integer check (duration_seconds >= 0),
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (module_id, user_id) references public.modules(id, user_id) on delete set null (module_id)
);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null,
  question_id uuid,
  question_text text not null,
  selected_answer jsonb,
  correct_answer jsonb not null,
  is_correct boolean not null,
  explanation text,
  topic text,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (attempt_id, user_id) references public.quiz_attempts(id, user_id) on delete cascade,
  foreign key (question_id, user_id) references public.quiz_questions(id, user_id) on delete set null (question_id)
);

create table if not exists public.mistake_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  answer_id uuid,
  attempt_id uuid,
  subject_id uuid,
  module_id uuid,
  question_text text not null,
  selected_answer jsonb,
  correct_answer jsonb,
  explanation text,
  topic text,
  error_category text not null default 'unclassified',
  corrected boolean not null default false,
  corrected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (answer_id, user_id) references public.quiz_answers(id, user_id) on delete set null (answer_id),
  foreign key (attempt_id, user_id) references public.quiz_attempts(id, user_id) on delete set null (attempt_id),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id),
  foreign key (module_id, user_id) references public.modules(id, user_id) on delete set null (module_id)
);

create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recommendation_type text not null check (recommendation_type in ('study','revision','grade','wellbeing','general')),
  title text not null,
  body text not null,
  source_record_ids uuid[] not null default '{}',
  status text not null default 'new' check (status in ('new','accepted','dismissed','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  notification_type text not null default 'general',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Useful indexes for common user-scoped queries.
create index if not exists subjects_user_created_idx on public.subjects(user_id, created_at desc) where archived_at is null;
create index if not exists chapters_subject_order_idx on public.chapters(user_id, subject_id, order_index) where archived_at is null;
create index if not exists modules_chapter_order_idx on public.modules(user_id, chapter_id, order_index) where archived_at is null;
create index if not exists tasks_user_due_idx on public.tasks(user_id, due_at) where archived_at is null;
create index if not exists tasks_subject_status_idx on public.tasks(user_id, subject_id, status) where archived_at is null;
create index if not exists assessments_subject_date_idx on public.assessments(user_id, subject_id, assessment_date) where archived_at is null;
create index if not exists study_sessions_user_started_idx on public.study_sessions(user_id, started_at desc);
create index if not exists mistakes_user_topic_idx on public.mistake_records(user_id, topic, corrected);
create index if not exists quiz_attempts_user_completed_idx on public.quiz_attempts(user_id, completed_at desc);
create index if not exists extracted_questions_user_doc_idx on public.extracted_questions(user_id, paper_document_id, created_at desc);
create index if not exists paper_docs_user_created_idx on public.paper_documents(user_id, created_at desc) where archived_at is null;
create index if not exists ai_usage_user_created_idx on public.ai_usage(user_id, created_at desc);

-- Keep updated_at consistent.
do $$
declare t text;
begin
  foreach t in array array['profiles','workspaces','user_preferences','subjects','chapters','modules','tasks','assessments','study_sessions','resources','goals','paper_documents','extracted_questions','quiz_questions','quiz_attempts','mistake_records','ai_recommendations']
  loop
    execute format('drop trigger if exists set_%I_updated_at on public.%I', t, t);
    execute format('create trigger set_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- Create an initial profile/workspace when a Supabase account is registered.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, user_id, full_name)
  values (new.id, new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (user_id) do nothing;
  insert into public.workspaces (user_id, name)
  values (new.id, 'My Academic Workspace')
  on conflict (user_id) do nothing;
  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill users who existed before this migration was applied.
insert into public.profiles (id, user_id, full_name)
select id, id, coalesce(raw_user_meta_data->>'full_name', '') from auth.users
on conflict (user_id) do nothing;
insert into public.workspaces (user_id, name)
select id, 'My Academic Workspace' from auth.users
on conflict (user_id) do nothing;
insert into public.user_preferences (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- RLS: each user can access only their own rows. API handlers additionally
-- verify the session and scope every query with the verified user id.
do $$
declare t text;
begin
  foreach t in array array['profiles','workspaces','user_preferences','subjects','chapters','modules','tasks','assessments','study_sessions','resources','goals','paper_documents','extracted_questions','quiz_questions','quiz_attempts','quiz_answers','mistake_records','ai_recommendations','notifications','ai_usage','audit_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('create policy %I on public.%I for select using (auth.uid() = user_id)', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('create policy %I on public.%I for insert with check (auth.uid() = user_id)', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format('create policy %I on public.%I for delete using (auth.uid() = user_id)', t || '_delete_own', t);
  end loop;
end $$;

-- Quiz question rows contain answer keys. They are server-managed only.
-- Authenticated browser roles cannot read, insert, update, or delete these rows.
drop policy if exists quiz_questions_select_own on public.quiz_questions;
drop policy if exists quiz_questions_insert_own on public.quiz_questions;
drop policy if exists quiz_questions_update_own on public.quiz_questions;
drop policy if exists quiz_questions_delete_own on public.quiz_questions;
revoke all on public.quiz_questions from anon, authenticated;
grant select, insert, update, delete on public.quiz_questions to service_role;

-- Attempts and answer snapshots are server-written history. A user may read
-- only their own records, but cannot forge or rewrite scores through PostgREST.
drop policy if exists quiz_attempts_insert_own on public.quiz_attempts;
drop policy if exists quiz_attempts_update_own on public.quiz_attempts;
drop policy if exists quiz_attempts_delete_own on public.quiz_attempts;
revoke insert, update, delete on public.quiz_attempts from anon, authenticated;
grant select, insert, update, delete on public.quiz_attempts to service_role;
drop policy if exists quiz_answers_insert_own on public.quiz_answers;
drop policy if exists quiz_answers_update_own on public.quiz_answers;
drop policy if exists quiz_answers_delete_own on public.quiz_answers;
revoke insert, update, delete on public.quiz_answers from anon, authenticated;
grant select, insert, update, delete on public.quiz_answers to service_role;

-- The rate-limit ledger must not be user-editable or user-readable.
drop policy if exists ai_usage_select_own on public.ai_usage;
drop policy if exists ai_usage_insert_own on public.ai_usage;
drop policy if exists ai_usage_update_own on public.ai_usage;
drop policy if exists ai_usage_delete_own on public.ai_usage;
revoke all on public.ai_usage from anon, authenticated;
grant select, insert, delete on public.ai_usage to service_role;

-- Private document bucket. Files are namespaced by auth user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('paper-library', 'paper-library', false, 15728640, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 15728640, allowed_mime_types = array['application/pdf'];

drop policy if exists "paper files select own" on storage.objects;
create policy "paper files select own" on storage.objects for select
using (bucket_id = 'paper-library' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "paper files insert own" on storage.objects;
create policy "paper files insert own" on storage.objects for insert
with check (bucket_id = 'paper-library' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "paper files update own" on storage.objects;
create policy "paper files update own" on storage.objects for update
using (bucket_id = 'paper-library' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'paper-library' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "paper files delete own" on storage.objects;
create policy "paper files delete own" on storage.objects for delete
using (bucket_id = 'paper-library' and (storage.foldername(name))[1] = auth.uid()::text);

-- Do not let the browser execute unrestricted service-role operations. The
-- anon/authenticated grants remain subject to RLS policies above.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on public.quiz_questions from anon, authenticated;
grant select, insert, update, delete on public.quiz_questions to service_role;
