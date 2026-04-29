create table if not exists public.focus_areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) >= 2 and char_length(title) <= 80),
  why text,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entry_focus_areas (
  entry_id uuid not null references public.entries (id) on delete cascade,
  focus_area_id uuid not null references public.focus_areas (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, focus_area_id)
);

create index if not exists focus_areas_user_status_idx
  on public.focus_areas (user_id, status);

create index if not exists entry_focus_areas_focus_area_id_idx
  on public.entry_focus_areas (focus_area_id);

alter table public.focus_areas enable row level security;
alter table public.entry_focus_areas enable row level security;

drop policy if exists "focus_areas_select_own" on public.focus_areas;
create policy "focus_areas_select_own"
  on public.focus_areas for select
  using (auth.uid() = user_id);

drop policy if exists "focus_areas_insert_own" on public.focus_areas;
create policy "focus_areas_insert_own"
  on public.focus_areas for insert
  with check (auth.uid() = user_id);

drop policy if exists "focus_areas_update_own" on public.focus_areas;
create policy "focus_areas_update_own"
  on public.focus_areas for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "focus_areas_delete_own" on public.focus_areas;
create policy "focus_areas_delete_own"
  on public.focus_areas for delete
  using (auth.uid() = user_id);

drop policy if exists "entry_focus_areas_select_own" on public.entry_focus_areas;
create policy "entry_focus_areas_select_own"
  on public.entry_focus_areas for select
  using (
    exists (
      select 1
      from public.focus_areas f
      where f.id = entry_focus_areas.focus_area_id
        and f.user_id = auth.uid()
    )
  );

drop policy if exists "entry_focus_areas_insert_own" on public.entry_focus_areas;
create policy "entry_focus_areas_insert_own"
  on public.entry_focus_areas for insert
  with check (
    exists (
      select 1
      from public.focus_areas f
      where f.id = entry_focus_areas.focus_area_id
        and f.user_id = auth.uid()
    )
    and exists (
      select 1
      from public.entries e
      where e.id = entry_focus_areas.entry_id
        and e.user_id = auth.uid()
    )
  );

drop policy if exists "entry_focus_areas_delete_own" on public.entry_focus_areas;
create policy "entry_focus_areas_delete_own"
  on public.entry_focus_areas for delete
  using (
    exists (
      select 1
      from public.focus_areas f
      where f.id = entry_focus_areas.focus_area_id
        and f.user_id = auth.uid()
    )
  );
