-- Use this when `public.tasks` already exists (skip 20260401000000_tasks.sql).
-- Ensures each auth user (including anonymous) only sees rows where user_id = auth.uid().

alter table public.tasks enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
drop policy if exists "tasks_insert_own" on public.tasks;
drop policy if exists "tasks_update_own" on public.tasks;
drop policy if exists "tasks_delete_own" on public.tasks;

create policy "tasks_select_own"
  on public.tasks for select
  using (auth.uid() = user_id);

-- Inserts must set user_id to auth.uid() (or use column default auth.uid()).
-- NULL/other values fail: with check (auth.uid() = user_id).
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

-- Optional: persisted order within each column for the Kanban board.
-- After running, set VITE_TASKS_HAS_POSITION=true in .env.local
-- alter table public.tasks add column position integer not null default 0;
-- create index if not exists tasks_user_status_position_idx
--   on public.tasks (user_id, status, position);
