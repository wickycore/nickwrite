create schema nickwrite_guest;
revoke all on schema nickwrite_guest from public,anon,authenticated;
grant usage on schema nickwrite_guest to anon,authenticated;
create table public.guest_threads(
 id uuid primary key default gen_random_uuid(),
 token_hash bytea not null unique,
 status text not null default 'open' check(status in ('open','closed')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '24 hours'
);
create table public.guest_messages(
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.guest_threads(id) on delete cascade,
 sender text not null default 'staff' check(sender in ('guest','staff')),
 body text not null check(char_length(btrim(body)) between 1 and 1000),
 created_at timestamptz not null default clock_timestamp()
);
create index guest_messages_thread_idx on public.guest_messages(thread_id,created_at,id);
alter table public.guest_threads enable row level security;
alter table public.guest_messages enable row level security;
revoke all on public.guest_threads,public.guest_messages from public,anon,authenticated;
grant select(id,status,created_at,expires_at),update(status) on public.guest_threads to authenticated;
grant select on public.guest_messages to authenticated;
grant insert(thread_id,body) on public.guest_messages to authenticated;
grant all on public.guest_threads,public.guest_messages to service_role;
create policy guest_threads_admin_read on public.guest_threads for select to authenticated using(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy guest_threads_admin_close on public.guest_threads for update to authenticated using(status='open' and exists(select 1 from public.admin_members a where a.user_id=(select auth.uid()))) with check(status='closed' and exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy guest_messages_admin_read on public.guest_messages for select to authenticated using(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy guest_messages_admin_send on public.guest_messages for insert to authenticated with check(sender='staff' and exists(select 1 from public.guest_threads t where t.id=thread_id and t.status='open' and t.expires_at>now()) and exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create function nickwrite_guest.exchange(p_token text,p_body text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare h bytea; t public.guest_threads%rowtype; result jsonb;
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invalid chat session'; end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 if p_body is not null then
  if char_length(btrim(p_body)) not between 1 and 1000 then raise exception 'Message must contain 1–1000 characters'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_token,713));
 end if;
 select * into t from public.guest_threads where token_hash=h;
 if not found then
  if p_body is null then return jsonb_build_object('status','new','messages','[]'::jsonb); end if;
  perform pg_catalog.pg_advisory_xact_lock(713,1);
  if (select count(*) from public.guest_threads where created_at>now()-interval '1 day')>=100 or (select count(*) from public.guest_threads)>=500 then raise exception 'Guest chat capacity reached; use WhatsApp'; end if;
  insert into public.guest_threads(token_hash) values(h) returning * into t;
 end if;
 if t.expires_at<=now() then return jsonb_build_object('status','expired','messages','[]'::jsonb); end if;
 if p_body is not null then
  if t.status<>'open' then raise exception 'Chat closed'; end if;
  if (select count(*) from public.guest_messages m where m.thread_id=t.id and m.sender='guest')>=100 or (select count(*) from public.guest_messages m where m.thread_id=t.id and m.sender='guest' and m.created_at>now()-interval '1 minute')>=8 then raise exception 'Guest message limit reached'; end if;
  insert into public.guest_messages(thread_id,sender,body) values(t.id,'guest',btrim(p_body));
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'sender',m.sender,'body',m.body,'created_at',m.created_at) order by m.created_at,m.id),'[]'::jsonb) into result from (select id,sender,body,created_at from public.guest_messages where thread_id=t.id order by created_at desc,id desc limit 100) m;
 return jsonb_build_object('status',t.status,'messages',result);
end; $$;
revoke all on function nickwrite_guest.exchange(text,text) from public,anon,authenticated;
grant execute on function nickwrite_guest.exchange(text,text) to anon,authenticated;
create function public.guest_chat(p_token text,p_body text default null) returns jsonb language sql security invoker set search_path='' as $$select nickwrite_guest.exchange(p_token,p_body)$$;
revoke all on function public.guest_chat(text,text) from public,anon,authenticated;
grant execute on function public.guest_chat(text,text) to anon,authenticated;
