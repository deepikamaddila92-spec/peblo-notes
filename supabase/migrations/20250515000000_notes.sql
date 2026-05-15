-- Peblo Notes: notes table, RLS, and updated_at trigger

create extension if not exists "pgcrypto";

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled Note',
  content text not null default '',
  tags text[] not null default '{}',
  category text not null default 'Work',
  archived boolean not null default false,
  shared boolean not null default false,
  share_id text unique,
  ai_summary text,
  action_items jsonb not null default '[]'::jsonb,
  ai_generated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notes_category_check check (
    category in ('Work', 'Personal', 'Learning', 'Ideas', 'Other')
  ),
  constraint notes_share_id_when_shared check (
    (shared = false and share_id is null) or (shared = true and share_id is not null)
  )
);

create index if not exists notes_user_id_idx on public.notes (user_id);
create index if not exists notes_user_archived_idx on public.notes (user_id, archived);
create index if not exists notes_share_id_idx on public.notes (share_id) where share_id is not null;

create or replace function public.set_notes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row
  execute function public.set_notes_updated_at();

alter table public.notes enable row level security;

-- Authenticated users: full access to own notes
create policy "notes_select_own"
  on public.notes for select
  to authenticated
  using (auth.uid() = user_id);

create policy "notes_insert_own"
  on public.notes for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "notes_update_own"
  on public.notes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "notes_delete_own"
  on public.notes for delete
  to authenticated
  using (auth.uid() = user_id);

-- Public read for shared notes (no login required)
create policy "notes_select_shared"
  on public.notes for select
  to anon, authenticated
  using (shared = true and share_id is not null);
