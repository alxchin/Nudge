-- Nudge database schema. Paste this whole file into Supabase:
-- Dashboard -> SQL Editor -> New query -> Run. Safe to run more than once.

-- ---------- Notes ----------
-- One row per note. Content and comments are stored as JSON exactly as the
-- editor produces them.
create table if not exists public.notes (
  user_id     uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  id          text   not null,
  title       text   not null default '',
  subject     text   not null default 'universal',
  style       text   not null default 'hints',
  instruction text   not null default '',
  content     jsonb,
  comments    jsonb  not null default '[]'::jsonb,
  created_at  bigint not null,
  updated_at  bigint not null,
  primary key (user_id, id)
);

-- Small per-note settings, e.g. the interview timer. (Added after the first
-- version; this line upgrades older databases.)
alter table public.notes add column if not exists meta jsonb not null default '{}'::jsonb;

-- Only signed-in users can reach this table at all (needed when "Automatically
-- expose new tables" is off), and row-level security below narrows that to
-- their own rows.
revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;

-- Row-level security: the database itself only lets people touch their own notes.
alter table public.notes enable row level security;

drop policy if exists "Own notes: read" on public.notes;
drop policy if exists "Own notes: insert" on public.notes;
drop policy if exists "Own notes: update" on public.notes;
drop policy if exists "Own notes: delete" on public.notes;

create policy "Own notes: read"   on public.notes for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own notes: insert" on public.notes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own notes: update" on public.notes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own notes: delete" on public.notes for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- Daily AI allowance ----------
create table if not exists public.usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);

-- Lines Nudge read that day, comment or not. (Added after the first version;
-- this line upgrades older databases.)
alter table public.usage add column if not exists reads int not null default 0;

-- Readable by its owner; only use_nudge() and use_read() below can change it.
revoke all on public.usage from anon, authenticated;
grant select on public.usage to authenticated;

alter table public.usage enable row level security;

drop policy if exists "Own usage: read" on public.usage;
create policy "Own usage: read" on public.usage for select to authenticated using ((select auth.uid()) = user_id);

-- Counts one nudge for the signed-in user and says whether they're still
-- within the daily limit. Runs with elevated rights so users can't edit
-- their own counter directly; calling it only ever increases your own count.
create or replace function public.use_nudge(daily_limit int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  used int;
begin
  if auth.uid() is null then
    return false;
  end if;
  insert into public.usage (user_id, day, count)
  values (auth.uid(), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = public.usage.count + 1
  returning count into used;
  return used <= daily_limit;
end;
$$;

revoke all on function public.use_nudge(int) from public, anon;
grant execute on function public.use_nudge(int) to authenticated;

-- Counts one line Nudge reads for the signed-in user and says whether it may
-- go ahead: they have nudges left today and are within the daily cap on lines
-- read. A line only uses a nudge if Nudge comments on it, so this cap is what
-- keeps quiet lines, or many lines sent at once, from adding up to unlimited
-- AI calls. Same rights as use_nudge(): it only ever increases your own count.
create or replace function public.use_read(daily_limit int, read_limit int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  nudges     int;
  lines_read int;
begin
  if auth.uid() is null then
    return false;
  end if;
  insert into public.usage (user_id, day, reads)
  values (auth.uid(), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set reads = public.usage.reads + 1
  returning count, reads into nudges, lines_read;
  return nudges < daily_limit and lines_read <= read_limit;
end;
$$;

revoke all on function public.use_read(int, int) from public, anon;
grant execute on function public.use_read(int, int) to authenticated;
