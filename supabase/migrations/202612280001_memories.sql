begin;

-- Only the server can read these tables. No policies for client roles.
create table public.album_access (
  id smallint primary key check (id = 1),
  login_hash text not null,
  pin_hash text not null
);
create table public.album_sessions (
  digest text primary key,
  expires_at timestamptz not null default (now() + interval '12 hours'),
  unlocked_until timestamptz
);
create index on public.album_sessions(expires_at);
create table public.album_limits (
  scope text primary key,
  attempts integer not null,
  ends_at timestamptz not null
);
create index on public.album_limits(ends_at);

create table public.recuerdos (
  id uuid primary key default gen_random_uuid(),
  asset uuid not null unique,
  kind text not null check (kind in ('photo','video')),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  category text not null,
  title text not null check (length(title) between 1 and 80),
  subtitle text not null default '' check (length(subtitle) <= 200),
  note text not null default '' check (length(note) <= 200),
  captured text,
  tag text not null default '',
  mat text not null default 'polaroid',
  created_at timestamptz not null default now()
);
create table public.prohibidos (like public.recuerdos including all);
alter table public.recuerdos add check (category in ('Aventuras','Momentos Graciosos','Amorcitos'));
alter table public.prohibidos add check (category = 'Prohibidos');
create index on public.recuerdos(category,created_at desc);
create index on public.prohibidos(created_at desc);

alter table public.album_access enable row level security;
alter table public.album_sessions enable row level security;
alter table public.album_limits enable row level security;
alter table public.recuerdos enable row level security;
alter table public.prohibidos enable row level security;
revoke all on public.album_access, public.album_sessions, public.album_limits,
 public.recuerdos, public.prohibidos from public, anon, authenticated;
grant select,insert,update,delete on public.album_access, public.album_sessions,
 public.album_limits, public.recuerdos, public.prohibidos to service_role;

-- Atomic counter shared across serverless instances.
create function public.album_attempt(bucket text, maximum integer, seconds integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  delete from public.album_sessions where expires_at <= now();
  delete from public.album_limits where ends_at <= now();
  insert into public.album_limits as l(scope,attempts,ends_at)
    values (bucket,1,now()+make_interval(secs=>seconds))
    on conflict(scope) do update set attempts = l.attempts + 1
    returning attempts into n;
  return n <= maximum;
end;
$$;
revoke all on function public.album_attempt(text,integer,integer) from public, anon, authenticated;
grant execute on function public.album_attempt(text,integer,integer) to service_role;
commit;
