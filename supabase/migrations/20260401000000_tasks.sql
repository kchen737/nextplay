-- Greenfield only: creates enum + `tasks` table from scratch.
-- If you already have `public.tasks`, do NOT run this file; use
-- 20260402000000_rls_existing_tasks.sql instead (+ optional `position` column).

-- Enable UUID extension (usually already on in Supabase)
create extension if not exists "pgcrypto";

-- Task status maps to Kanban columns
create type public.task_status as enum (
  'todo',
  'in_progress',
  'in_review',
  'done'
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_id_status_position_idx on public.tasks (user_id, status, position);

alter table public.tasks enable row level security;

create policy "tasks_select_own"
  on public.tasks for select
  using (auth.uid() = user_id);

create policy "tasks_insert_own"
  on public.tasks for insert
  with check (auth.uid() = user_id);

create policy "tasks_update_own"
  on public.tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "tasks_delete_own"
  on public.tasks for delete
  using (auth.uid() = user_id);

create or replace function public.set_tasks_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row
  execute function public.set_tasks_updated_at();

-- Enable Realtime for `tasks` in Dashboard → Database → tables → Replication,
-- or: alter publication supabase_realtime add table public.tasks;

