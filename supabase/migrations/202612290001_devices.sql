begin;

-- One pattern per person. Each one is bound to the first phone that uses it,
-- so there can never be more than two linked phones.
create table public.album_devices (
  slot smallint primary key check (slot in (1, 2)),
  name text not null check (length(name) between 1 and 40),
  pattern_hash text not null,
  device_hash text unique,
  bound_at timestamptz
);
alter table public.album_devices enable row level security;
revoke all on public.album_devices from public, anon, authenticated;
grant select,insert,update,delete on public.album_devices to service_role;
commit;
