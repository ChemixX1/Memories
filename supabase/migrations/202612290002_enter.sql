begin;

-- Whole pattern login in one round trip. p_pattern null only asks for the lock.
-- Five misses lock a linked phone for 5 minutes, and unknown phones for 15.
create function public.album_enter(p_device text, p_pattern text, p_session text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  own public.album_devices;
  target smallint;
  bucket text;
  pause interval;
  tries integer;
  until timestamptz;
begin
  select * into own from public.album_devices where device_hash = p_device;
  if own.slot is not null then
    bucket := 'pattern:' || own.slot;
    pause := interval '5 minutes';
  elsif exists (select 1 from public.album_devices where device_hash is null) then
    -- Shared by every unknown phone, so new keys don't earn new attempts.
    bucket := 'pattern:new';
    pause := interval '15 minutes';
  else
    return jsonb_build_object('status', 403);
  end if;

  -- One attempt at a time, or parallel guesses could slip past the counter.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(bucket));
  select attempts, ends_at into tries, until from public.album_limits
    where scope = bucket and ends_at > clock_timestamp();
  if tries >= 5 then
    return jsonb_build_object('status', 429,
      'wait', ceil(extract(epoch from until - clock_timestamp())));
  end if;
  if p_pattern is null then
    return jsonb_build_object('status', 200);
  end if;

  if own.slot is not null then
    if own.pattern_hash = p_pattern then target := own.slot; end if;
  else
    update public.album_devices set device_hash = p_device, bound_at = now()
      where device_hash is null and pattern_hash = p_pattern returning slot into target;
  end if;

  if target is null then
    tries := coalesce(tries, 0) + 1;
    until := clock_timestamp() + case when tries >= 5 then pause else interval '10 minutes' end;
    insert into public.album_limits(scope, attempts, ends_at) values (bucket, tries, until)
      on conflict (scope) do update set attempts = excluded.attempts, ends_at = excluded.ends_at;
    if tries >= 5 then
      return jsonb_build_object('status', 429, 'wait', extract(epoch from pause));
    end if;
    return jsonb_build_object('status', 401);
  end if;

  delete from public.album_limits where scope = bucket;
  delete from public.album_sessions where expires_at <= now();
  insert into public.album_sessions(digest) values (p_session);
  return jsonb_build_object('status', 200);
end;
$$;
revoke all on function public.album_enter(text,text,text) from public, anon, authenticated;
grant execute on function public.album_enter(text,text,text) to service_role;
commit;
