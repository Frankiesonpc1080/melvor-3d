-- Only the authenticated RPC can change the private consent journal.
create schema if not exists island_private;
revoke all on schema island_private from public, anon;
grant usage on schema island_private to authenticated;
create table island_private.trades (
  id uuid primary key,
  a uuid not null, a_slot text not null, a_rev bigint not null,
  b uuid not null, b_slot text not null, b_rev bigint,
  give_a jsonb not null, give_b jsonb not null,
  decision text not null default 'waiting',
  deadline timestamptz not null default (now()+interval '45 seconds')
);
alter table island_private.trades enable row level security;
revoke all on island_private.trades from public,anon,authenticated;

-- Compute one leg without writing anything. Invalid quantities, missing items,
-- and insufficient currency abort both legs together.
create function island_private.swap_items(data jsonb, outgoing jsonb, incoming jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
  bank jsonb := data->'bank';
  pending jsonb := coalesce(data->'overflow','{}');
  gp bigint := (data->>'gp')::bigint;
  offer jsonb;
  direction integer;
  item record;
  n bigint;
  balance bigint;
  capacity integer := (data->>'maxBankSlots')::integer;
begin
  if gp is null or capacity is null or jsonb_typeof(bank) is distinct from 'object' then return null; end if;
  foreach direction in array array[-1,1] loop
    offer := case when direction=-1 then outgoing else incoming end;
    if jsonb_typeof(offer->'gp') is distinct from 'number'
       or jsonb_typeof(offer->'items') is distinct from 'object' then return null; end if;
    n := (offer->>'gp')::bigint;
    gp := gp + direction*n;
    if n<0 or gp not between 0 and 9007199254740991 then return null; end if;
    for item in select * from jsonb_each(offer->'items') loop
      if item.key !~ '^[A-Za-z0-9_-]{1,128}$' or jsonb_typeof(item.value)<>'number' then return null; end if;
      n := item.value::text::bigint;
      balance := coalesce((bank->>item.key)::bigint,0) + direction*n;
      if n<1 or balance not between 0 and 9007199254740991 then return null; end if;
      if balance=0 then bank:=bank-item.key;
      elsif direction=1 and not (bank ? item.key) and
          (select count(*) from jsonb_object_keys(bank))>=capacity then
        pending:=jsonb_set(pending,array[item.key],to_jsonb(coalesce((pending->>item.key)::bigint,0)+n));
      else bank:=jsonb_set(bank,array[item.key],to_jsonb(balance)); end if;
    end loop;
  end loop;
  return data || jsonb_build_object('bank',bank,'gp',gp,'overflow',pending);
end $$;
revoke all on function island_private.swap_items(jsonb,jsonb,jsonb) from public,anon,authenticated;

create function island_private.trade(tx uuid, own_slot text, expected bigint, partner uuid,
  other_slot text, giving jsonb, taking jsonb, cancel_trade boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  r island_private.trades;
  first_party boolean;
  left_save jsonb;
  right_save jsonb;
  result_rev bigint;
begin
  if me is null or partner is null or partner=me or tx is null or expected is null or expected<1
    or own_slot is null or other_slot is null or giving is null or taking is null or cancel_trade is null
    or length(own_slot) not between 1 and 128 or length(other_slot) not between 1 and 128
    or octet_length(giving::text)+octet_length(taking::text)>65536 then
    raise exception 'Invalid request';
  end if;
  insert into island_private.trades(id,a,a_slot,a_rev,b,b_slot,give_a,give_b)
    values(tx,me,own_slot,expected,partner,other_slot,giving,taking) on conflict do nothing;
  select * into strict r from island_private.trades where id=tx for update;
  first_party:=me=r.a and own_slot=r.a_slot and partner=r.b and other_slot=r.b_slot;
  if not first_party and not (me=r.b and own_slot=r.b_slot and partner=r.a and other_slot=r.a_slot)
    then raise exception 'Invalid participants'; end if;

  if r.decision='waiting' then
    if cancel_trade or now()>=r.deadline or
       (first_party and (giving<>r.give_a or taking<>r.give_b or expected<>r.a_rev)) or
       (not first_party and (giving<>r.give_b or taking<>r.give_a)) then
      r.decision:='aborted';
    elsif not first_party then
      r.b_rev:=expected;
      -- Serialize overlapping transactions in deterministic character order.
      perform 1 from public.island_saves where (owner,slot) in ((r.a,r.a_slot),(r.b,r.b_slot))
        order by owner,slot for update;
      select payload into left_save from public.island_saves where owner=r.a and slot=r.a_slot and revision=r.a_rev;
      select payload into right_save from public.island_saves where owner=r.b and slot=r.b_slot and revision=r.b_rev;
      r.decision:='aborted';
      if left_save is not null and right_save is not null then
        begin
          left_save:=island_private.swap_items(left_save,r.give_a,r.give_b);
          right_save:=island_private.swap_items(right_save,r.give_b,r.give_a);
          if left_save is not null and right_save is not null then
            update public.island_saves set payload=left_save where owner=r.a and slot=r.a_slot returning revision into strict r.a_rev;
            update public.island_saves set payload=right_save where owner=r.b and slot=r.b_slot returning revision into strict r.b_rev;
            r.decision:='committed';
          end if;
        exception when data_exception or check_violation then r.decision:='aborted';
        end;
      end if;
    end if;
    update island_private.trades set decision=r.decision,a_rev=r.a_rev,b_rev=r.b_rev where id=tx;
  end if;
  result_rev:=case when first_party then r.a_rev else r.b_rev end;
  return jsonb_build_object('decision',r.decision,'revision',result_rev);
end $$;
revoke all on function island_private.trade(uuid,text,bigint,uuid,text,jsonb,jsonb,boolean) from public,anon;
grant execute on function island_private.trade(uuid,text,bigint,uuid,text,jsonb,jsonb,boolean) to authenticated;

create function public.island_trade(tx uuid, own_slot text, expected bigint, partner uuid,
  other_slot text, giving jsonb, taking jsonb, cancel_trade boolean)
returns jsonb language sql security invoker set search_path='' as $$
  select island_private.trade(tx,own_slot,expected,partner,other_slot,giving,taking,cancel_trade);
$$;
revoke all on function public.island_trade(uuid,text,bigint,uuid,text,jsonb,jsonb,boolean) from public,anon;
grant execute on function public.island_trade(uuid,text,bigint,uuid,text,jsonb,jsonb,boolean) to authenticated;
