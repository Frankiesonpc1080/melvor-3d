begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); tx uuid:=gen_random_uuid();
  ga jsonb:='{"gp":25,"items":{}}'; gb jsonb:='{"gp":0,"items":{"raw_shrimp":3}}';
  seed jsonb:='{"gp":100,"bank":{"raw_shrimp":10},"maxBankSlots":20}';
  result jsonb;
begin
  insert into auth.users(id) values(a),(b);
  insert into public.island_saves(owner,slot,payload) values(a,'alice',seed),(b,'bob',seed);
  perform set_config('request.jwt.claim.sub',a::text,true);
  execute 'set local role authenticated';
  result:=public.island_trade(tx,'alice',1,b,'bob',ga,gb,false);
  if result->>'decision'<>'waiting' then raise exception 'early commit'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  result:=public.island_trade(tx,'bob',1,a,'alice',gb,ga,false);
  if result->>'decision'<>'committed' or result->>'revision'<>'2' then raise exception 'commit %',result; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  result:=public.island_trade(tx,'alice',1,b,'bob',ga,gb,true);
  if result->>'decision'<>'committed' then raise exception 'late cancel'; end if;
  tx:=gen_random_uuid();
  perform public.island_trade(tx,'alice',2,b,'bob',ga,gb,false);
  perform set_config('request.jwt.claim.sub',b::text,true);
  result:=public.island_trade(tx,'bob',1,a,'alice',gb,ga,false);
  if result->>'decision'<>'aborted' then raise exception 'stale revision'; end if;
  tx:=gen_random_uuid();
  perform public.island_trade(tx,'bob',2,a,'alice',gb,ga,true);
  perform set_config('request.jwt.claim.sub',a::text,true);
  result:=public.island_trade(tx,'alice',2,b,'bob',ga,gb,false);
  if result->>'decision'<>'aborted' then raise exception 'cancel'; end if;
  execute 'reset role';
  if (select count(*) from public.island_saves where revision=2 and
      ((owner=a and payload->>'gp'='75' and payload#>>'{bank,raw_shrimp}'='13') or
       (owner=b and payload->>'gp'='125' and payload#>>'{bank,raw_shrimp}'='7')))<>2
    then raise exception 'incorrect balances'; end if;
end $$;
rollback;
