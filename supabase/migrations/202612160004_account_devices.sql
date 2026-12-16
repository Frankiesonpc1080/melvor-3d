create function island_private.active_session() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.sessions where user_id=auth.uid()
    and id=(auth.jwt()->>'session_id')::uuid and (not_after is null or not_after>now()))
$$;
create policy require_active_session on public.island_saves as restrictive
  for all to authenticated using ((select island_private.active_session()))
  with check ((select island_private.active_session()));

create function island_private.manage_devices(sign_out uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid();
  current_id uuid := (auth.jwt()->>'session_id')::uuid;
begin
  if not island_private.active_session() then return null; end if;
  if sign_out is not null and sign_out<>current_id then
    delete from auth.sessions where id=sign_out and user_id=me;
  end if;
  return (select jsonb_agg(jsonb_build_object('id',id,'current',id=current_id,
    'agent',left(user_agent,320),'started',created_at,'refreshed',refreshed_at)
    order by (id=current_id) desc, created_at desc)
    from auth.sessions where user_id=me and (not_after is null or not_after>now()));
end $$;
create function public.island_devices(sign_out uuid default null) returns jsonb
language sql security invoker set search_path='' as $$
  select island_private.manage_devices(sign_out)
$$;
revoke all on function island_private.active_session(),island_private.manage_devices(uuid),public.island_devices(uuid) from public,anon;
grant execute on function island_private.active_session(),island_private.manage_devices(uuid),public.island_devices(uuid) to authenticated;
