create table public.guest_quotes(
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null unique references public.guest_threads(id) on delete cascade,
 amount_cents integer not null check(amount_cents between 100 and 1000000),
 scope text not null check(char_length(btrim(scope)) between 1 and 1500),
 status text not null default 'offered' check(status in ('offered','accepted','declined')),
 created_at timestamptz not null default now(),
 responded_at timestamptz
);
alter table public.guest_quotes enable row level security;
revoke all on public.guest_quotes from public,anon,authenticated;
grant select on public.guest_quotes to authenticated;
grant all on public.guest_quotes to service_role;
create policy guest_quote_staff_or_owner_read on public.guest_quotes for select to authenticated using(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())) or exists(select 1 from public.guest_conversation_claims c where c.thread_id=guest_quotes.thread_id and c.user_id=(select auth.uid())));
alter table public.guest_threads add column access_window timestamptz, add column access_count integer not null default 0;
create function nickwrite_guest.limit_access(p_thread uuid) returns void language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 update public.guest_threads set access_count=case when access_window is null or access_window<=clock_timestamp()-interval '1 minute' then 1 else access_count+1 end,access_window=case when access_window is null or access_window<=clock_timestamp()-interval '1 minute' then clock_timestamp() else access_window end where id=p_thread returning access_count into n;
 if n>24 then raise exception 'Guest access limit reached';end if;
end; $$;
revoke all on function nickwrite_guest.limit_access(uuid) from public,anon,authenticated;
create or replace function nickwrite_guest.exchange(p_token text,p_body text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare h bytea; t public.guest_threads%rowtype; result jsonb; q jsonb;
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invalid chat session'; end if;
 h:=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'));
 if p_body is not null then
  if char_length(btrim(p_body)) not between 1 and 1000 then raise exception 'Message must contain 1–1000 characters'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_token,713));
 end if;
 select * into t from public.guest_threads where token_hash=h for update;
 if not found then
  if p_body is null then return jsonb_build_object('status','new','messages','[]'::jsonb); end if;
  perform pg_catalog.pg_advisory_xact_lock(713,1);
  if (select count(*) from public.guest_threads where created_at>now()-interval '1 day')>=100 or (select count(*) from public.guest_threads)>=500 then raise exception 'Guest chat capacity reached; use WhatsApp'; end if;
  insert into public.guest_threads(token_hash) values(h) returning * into t;
 end if;
 if t.expires_at<=now() then return jsonb_build_object('status','expired','messages','[]'::jsonb); end if;
 perform nickwrite_guest.limit_access(t.id);
 if p_body is not null then
  if t.status<>'open' then raise exception 'Chat closed'; end if;
  if (select count(*) from public.guest_messages m where m.thread_id=t.id and m.sender='guest')>=100 or (select count(*) from public.guest_messages m where m.thread_id=t.id and m.sender='guest' and m.created_at>now()-interval '1 minute')>=8 then raise exception 'Guest message limit reached'; end if;
  insert into public.guest_messages(thread_id,sender,body) values(t.id,'guest',btrim(p_body));
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'sender',m.sender,'body',m.body,'created_at',m.created_at) order by m.created_at,m.id),'[]'::jsonb) into result from (select id,sender,body,created_at from public.guest_messages where thread_id=t.id order by created_at desc,id desc limit 100) m;
 select jsonb_build_object('id',g.id,'amount_cents',g.amount_cents,'scope',g.scope,'status',g.status,'created_at',g.created_at,'responded_at',g.responded_at) into q from public.guest_quotes g where g.thread_id=t.id;
 return jsonb_build_object('status',t.status,'messages',result,'reference','G-'||upper(substr(t.id::text,1,8)),'expires_at',t.expires_at,'quote',q);
end; $$;
create function nickwrite_guest.issue_quote(p_thread uuid,p_amount integer,p_scope text) returns uuid language plpgsql security definer set search_path='' as $$
declare t public.guest_threads%rowtype; qid uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members a where a.user_id=auth.uid()) then raise exception 'Staff required';end if;
 select * into t from public.guest_threads where id=p_thread for update;
 if not found or t.status<>'open' or t.expires_at<=now() then raise exception 'Conversation unavailable';end if;
 insert into public.guest_quotes(thread_id,amount_cents,scope) values(t.id,p_amount,btrim(p_scope)) returning id into qid;
 return qid;
end; $$;
create function public.issue_guest_quote(p_thread uuid,p_amount integer,p_scope text) returns uuid language sql security invoker set search_path='' as $$select nickwrite_guest.issue_quote(p_thread,p_amount,p_scope)$$;
revoke all on function nickwrite_guest.issue_quote(uuid,integer,text),public.issue_guest_quote(uuid,integer,text) from public,anon,authenticated;
grant execute on function nickwrite_guest.issue_quote(uuid,integer,text),public.issue_guest_quote(uuid,integer,text) to authenticated;
create function nickwrite_guest.respond_quote(p_token text,p_quote uuid,p_decision text) returns text language plpgsql security definer set search_path='' as $$
declare t public.guest_threads%rowtype; q public.guest_quotes%rowtype;
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' or p_decision is null or p_decision not in ('accepted','declined') then raise exception 'Invalid response';end if;
 select * into t from public.guest_threads where token_hash=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8')) for update;
 if not found or t.status<>'open' or t.expires_at<=now() then raise exception 'Conversation unavailable';end if;
 perform nickwrite_guest.limit_access(t.id);
 select * into q from public.guest_quotes where id=p_quote and thread_id=t.id for update;
 if not found then raise exception 'Quotation unavailable';end if;
 if q.status=p_decision then return q.status;end if;
 if q.status<>'offered' then raise exception 'Quotation already answered';end if;
 update public.guest_quotes set status=p_decision,responded_at=clock_timestamp() where id=q.id;
 return p_decision;
end; $$;
create function public.respond_guest_quote(p_token text,p_quote uuid,p_decision text) returns text language sql security invoker set search_path='' as $$select nickwrite_guest.respond_quote(p_token,p_quote,p_decision)$$;
revoke all on function nickwrite_guest.respond_quote(text,uuid,text),public.respond_guest_quote(text,uuid,text) from public,anon,authenticated;
grant execute on function nickwrite_guest.respond_quote(text,uuid,text),public.respond_guest_quote(text,uuid,text) to anon,authenticated;
create function nickwrite_guest.guard_message() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.guest_threads%rowtype;
begin
 select * into t from public.guest_threads where id=new.thread_id for update;
 if not found or t.status<>'open' or t.expires_at<=now() then raise exception 'Conversation unavailable';end if;
 if (select count(*) from public.guest_messages m where m.thread_id=t.id and m.sender=new.sender)>=100 then raise exception 'Conversation message limit reached';end if;
 return new;
end; $$;
revoke all on function nickwrite_guest.guard_message() from public,anon,authenticated;
create trigger guest_message_guard before insert on public.guest_messages for each row execute function nickwrite_guest.guard_message();
