create table public.guest_conversation_claims(
 thread_id uuid primary key references public.guest_threads(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 claimed_at timestamptz not null default now()
);
create index guest_claims_owner_idx on public.guest_conversation_claims(user_id,claimed_at desc);
alter table public.guest_conversation_claims enable row level security;
revoke all on public.guest_conversation_claims from public,anon,authenticated;
grant select on public.guest_conversation_claims to authenticated;
grant all on public.guest_conversation_claims to service_role;
create policy guest_claims_owner_read on public.guest_conversation_claims for select to authenticated using(user_id=(select auth.uid()));
create policy guest_messages_claimed_owner_read on public.guest_messages for select to authenticated using(exists(select 1 from public.guest_conversation_claims c where c.thread_id=guest_messages.thread_id and c.user_id=(select auth.uid())));
create function nickwrite_guest.claim_conversation(p_token text) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); h bytea; t public.guest_threads%rowtype; owner_id uuid;
begin
 if who is null or not exists(select 1 from auth.users u where u.id=who and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false) and u.deleted_at is null) then raise exception 'Confirmed account required'; end if;
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Conversation unavailable'; end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_token,713));
 select * into t from public.guest_threads where token_hash=h for update;
 if not found then raise exception 'Conversation unavailable'; end if;
 select c.user_id into owner_id from public.guest_conversation_claims c where c.thread_id=t.id;
 if found then
  if owner_id=who then return t.id; end if;
  raise exception 'Conversation unavailable';
 end if;
 if t.expires_at<=now() or not exists(select 1 from public.guest_messages m where m.thread_id=t.id and m.sender='guest') then raise exception 'Conversation unavailable'; end if;
 insert into public.guest_conversation_claims(thread_id,user_id) values(t.id,who);
 update public.guest_threads set status='closed',expires_at=least(expires_at,now()) where id=t.id;
 return t.id;
end; $$;
revoke all on function nickwrite_guest.claim_conversation(text) from public,anon,authenticated;
grant execute on function nickwrite_guest.claim_conversation(text) to authenticated;
create function public.claim_guest_conversation(p_token text) returns uuid language sql security invoker set search_path='' as $$select nickwrite_guest.claim_conversation(p_token)$$;
revoke all on function public.claim_guest_conversation(text) from public,anon,authenticated;
grant execute on function public.claim_guest_conversation(text) to authenticated;
