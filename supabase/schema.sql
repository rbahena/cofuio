-- cofuio V1 — Supabase PostgreSQL Schema
-- Run this script in the Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. User preferences (1:1 with auth.users)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  language text not null default 'en' check (language in ('en', 'es')),
  pomodoro_min integer not null default 25 check (pomodoro_min between 1 and 120),
  short_break_min integer not null default 5 check (short_break_min between 1 and 60),
  long_break_min integer not null default 15 check (long_break_min between 1 and 90),
  cycles_before_long_break integer not null default 4 check (cycles_before_long_break between 1 and 12),
  sound_enabled boolean not null default true,
  notifications_enabled boolean not null default false,
  auto_start_break boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Lightweight tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_tasks_user_status on public.tasks(user_id, status, created_at desc);

-- 3. Focus sessions (Pomodoro, 5-Minute Rule, Free continuation)
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  session_type text not null check (session_type in ('pomodoro', 'five_min_rule', 'free')),
  target_duration_sec integer not null check (target_duration_sec >= 0),
  actual_duration_sec integer not null check (actual_duration_sec >= 0),
  status text not null check (status in ('completed', 'cancelled')),
  continued_after boolean,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index if not exists idx_focus_sessions_user_started on public.focus_sessions(user_id, started_at desc);

-- Updated_at trigger for user_preferences
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- Auto-create default preferences on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_preferences (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security (RLS)
alter table public.user_preferences enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;

create policy "Users manage own preferences"
  on public.user_preferences
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own tasks"
  on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own focus sessions"
  on public.focus_sessions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
