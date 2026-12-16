-- One private character per normalized local account name and signed-in cloud user.
create table public.island_saves (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot text not null check (char_length(slot) between 1 and 128),
  revision bigint not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text) <= 1000000),
  updated_at timestamptz not null default now(),
  primary key(owner,slot)
);
alter table public.island_saves enable row level security;
revoke all on public.island_saves from public, anon, authenticated;
grant select,insert(slot,payload),update(payload) on public.island_saves to authenticated;
create policy own_character on public.island_saves for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create function public.advance_island_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
create trigger advance_revision before update on public.island_saves
  for each row execute function public.advance_island_revision();
