-- Trade decisions are available only through the participant-checked RPC.
create policy no_direct_trade_access on island_private.trades
  as restrictive for all to public using (false) with check (false);
