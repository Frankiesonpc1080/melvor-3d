-- One active game per account. Auth sessions alone do not distinguish browser tabs.
create table island_private.play_sessions (
  owner uuid primary key references auth.users(id) on delete cascade,
  session_id uuid not null,
  player uuid not null,
  expires_at timestamptz not null
);
alter table island_private.play_sessions enable row level security;
revoke all on island_private.play_sessions from public, anon, authenticated;

create function island_private.play_session(action text, player_id uuid, previous_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  sid uuid := (auth.jwt()->>'session_id')::uuid;
  until_time timestamptz := clock_timestamp()+interval '60 seconds';
begin
  if not island_private.active_session() or player_id is null then return false; end if;
  if action='claim' then
    insert into island_private.play_sessions as p values(me,sid,player_id,until_time)
    on conflict(owner) do update set session_id=sid,player=player_id,expires_at=until_time
    where p.expires_at<=clock_timestamp() or p.player=previous_id
      or (p.player=player_id and p.session_id=sid)
      or not exists(select 1 from auth.sessions s where s.user_id=me and s.id=p.session_id);
  elsif action='renew' then
    update island_private.play_sessions set expires_at=until_time
      where owner=me and session_id=sid and player=player_id;
  elsif action='release' then
    update island_private.play_sessions set expires_at=clock_timestamp()
      where owner=me and session_id=sid and player=player_id;
  else return false;
  end if;
  return found;
end $$;

create function public.island_play_session(action text, player_id uuid, previous_id uuid default null)
returns boolean language sql security invoker set search_path='' as $$
  select island_private.play_session(action,player_id,previous_id)
$$;

create function island_private.can_play() returns boolean
language plpgsql security definer set search_path='' as $$
declare p island_private.play_sessions;
begin
  if not island_private.active_session() then return false; end if;
  select * into p from island_private.play_sessions where owner=auth.uid() for share;
  -- Existing clients can finish saving until this account first uses the new client.
  if not found then return true; end if;
  return coalesce(p.session_id=(auth.jwt()->>'session_id')::uuid
    and ('isle/'||p.player::text)=(current_setting('request.headers',true)::jsonb->>'x-client-info')
    and p.expires_at>clock_timestamp(),false);
end $$;
create policy active_writer_insert on public.island_saves as restrictive
  for insert to authenticated with check ((select island_private.can_play()));
create policy active_writer_update on public.island_saves as restrictive
  for update to authenticated using ((select island_private.can_play())) with check ((select island_private.can_play()));

create or replace function public.island_trade(tx uuid, own_slot text, expected bigint, partner uuid,
  other_slot text, giving jsonb, taking jsonb, cancel_trade boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  if not island_private.can_play() then raise exception 'Inactive play session'; end if;
  return island_private.trade(tx,own_slot,expected,partner,other_slot,giving,taking,cancel_trade);
end $$;
revoke all on function island_private.play_session(text,uuid,uuid), public.island_play_session(text,uuid,uuid), island_private.can_play() from public,anon;
grant execute on function island_private.play_session(text,uuid,uuid), public.island_play_session(text,uuid,uuid), island_private.can_play() to authenticated;
