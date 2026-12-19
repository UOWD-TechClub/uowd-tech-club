-- The site's database: portal accounts, sessions, editable content, the
-- contact inbox, newsletter sign-ups, an activity log and uploaded images.
-- Apply with `npm run db:push`. Never edit a migration that has been applied:
-- add a new file.

create type public.portal_role as enum ('admin', 'teams', 'events', 'news', 'gallery', 'inbox');

-- One row per portal user. Supabase Auth owns the email login and password.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  name text not null check (char_length(name) between 1 and 80),
  roles public.portal_role[] not null check (cardinality(roles) > 0),
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

-- Only the SHA-256 of each session token is stored, so a leaked table cannot
-- be replayed as a cookie.
create table public.sessions (
  token_hash text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user on public.sessions (user_id);

-- Sign-in tries, for locking an email out after too many. See begin_login.
create table public.login_attempts (
  id bigint generated always as identity primary key,
  email text not null,
  at timestamptz not null default now()
);
create index login_attempts_email on public.login_attempts (email, at);

-- One JSON document per section, plus a ":staged" working copy. `json`, not
-- `jsonb`: jsonb reorders keys, and the portal finds unpublished changes by
-- comparing the text of the two copies.
create table public.content (
  key text primary key check (key in (
    'events', 'news', 'gallery', 'teams',
    'events:staged', 'news:staged', 'gallery:staged'
  )),
  value json not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 120),
  email text not null check (char_length(email) <= 200),
  topic text not null check (char_length(topic) <= 100),
  message text not null check (char_length(message) <= 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  archived boolean not null default false,
  deleted_at timestamptz
);
create index messages_list on public.messages (archived, created_at desc);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 200),
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table public.activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin text not null,
  action text not null,
  target text not null
);

-- One row per image in the R2 bucket, under the same key.
create table public.media (
  key text primary key,
  name text not null,
  content_type text not null,
  size integer not null,
  width integer,
  height integer,
  uploaded_at timestamptz not null default now(),
  uploaded_by text not null
);

-- Functions ------------------------------------------------------------------
-- supabase-js has no transactions, so writes that belong together live here.

-- Call before checking a password. Records the try and returns true, or
-- returns false when this email already has 5 in the last 15 minutes. The
-- lock makes simultaneous tries for one email queue up and count one by one.
create function public.begin_login(p_email text) returns boolean
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(lower(p_email), 0));
  delete from public.login_attempts where at < now() - interval '15 minutes';
  if (select count(*) from public.login_attempts where email = lower(p_email)) >= 5 then
    return false;
  end if;
  insert into public.login_attempts (email) values (lower(p_email));
  return true;
end;
$$;

-- Call once the password is right. Fails for a user with no profile. Also
-- clears expired sessions and the email's sign-in tries.
create function public.create_session(p_user_id uuid, p_token_hash text, p_expires_at timestamptz) returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.sessions where expires_at < now();
  insert into public.sessions (token_hash, user_id, expires_at) values (p_token_hash, p_user_id, p_expires_at);
  update public.profiles set last_login_at = now() where id = p_user_id;
  delete from public.login_attempts where email = (select email from public.profiles where id = p_user_id);
end;
$$;

-- Adds a line to the activity log, which keeps its last 500.
create function public.log_activity(p_admin text, p_action text, p_target text) returns void
language plpgsql
set search_path = ''
as $$
declare
  new_id bigint;
begin
  insert into public.activity (admin, action, target) values (p_admin, p_action, p_target) returning id into new_id;
  delete from public.activity where id <= new_id - 500;
end;
$$;

-- Access ---------------------------------------------------------------------
-- The browser never talks to Supabase. RLS is on with no policies, so the
-- publishable key can read and write nothing; the server uses the secret key.
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.login_attempts enable row level security;
alter table public.content enable row level security;
alter table public.messages enable row level security;
alter table public.subscribers enable row level security;
alter table public.activity enable row level security;
alter table public.media enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- The same for tables and functions that later migrations add. A new table
-- still needs its own `enable row level security`.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant execute on functions to service_role;
