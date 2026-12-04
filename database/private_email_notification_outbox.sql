create schema nickwrite_private;
revoke all on schema nickwrite_private from public, anon, authenticated;
create table nickwrite_private.email_outbox (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.support_requests(id) on delete cascade,
 recipient_user_id uuid not null references auth.users(id) on delete cascade,
 event_id uuid not null,
 kind text not null check(kind in ('new_request','quote_offered','quote_accepted','quote_declined','new_message')),
 state text not null default 'pending' check(state in ('pending','sending','sent','failed','skipped')),
 created_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(kind,event_id,recipient_user_id)
);
alter table nickwrite_private.email_outbox enable row level security;
revoke all on nickwrite_private.email_outbox from public,anon,authenticated;
create index email_outbox_pending_idx on nickwrite_private.email_outbox(state,created_at);
create index email_outbox_request_idx on nickwrite_private.email_outbox(request_id);
create index email_outbox_recipient_idx on nickwrite_private.email_outbox(recipient_user_id);
create function nickwrite_private.enqueue_email_event() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid; actor_id uuid := auth.uid(); request_key uuid; event_kind text; event_key uuid; notify_staff boolean := false;
begin
 if actor_id is null then return new; end if;
 if TG_TABLE_NAME='support_requests' then
  if new.user_id<>actor_id then return new; end if;
  request_key:=new.id; event_key:=new.id; owner_id:=new.user_id; event_kind:='new_request'; notify_staff:=true;
 elsif TG_TABLE_NAME='quotes' then
  request_key:=new.request_id; event_key:=new.id;
  select r.user_id into owner_id from public.support_requests r where r.id=request_key;
  if TG_OP='INSERT' then
   if not exists(select 1 from public.admin_members a where a.user_id=actor_id) then return new; end if;
   event_kind:='quote_offered';
  elsif old.status='offered' and new.status in ('accepted','declined') and owner_id=actor_id then
   event_kind:='quote_'||new.status; notify_staff:=true;
  else return new;
  end if;
 elsif TG_TABLE_NAME='request_messages' then
  if new.sender_id<>actor_id then return new; end if;
  request_key:=new.request_id; event_key:=new.id;
  select r.user_id into owner_id from public.support_requests r where r.id=request_key;
  if owner_id=actor_id then notify_staff:=true;
  elsif not exists(select 1 from public.admin_members a where a.user_id=actor_id) then return new;
  end if;
  event_kind:='new_message';
 else return new;
 end if;
 if notify_staff then
  insert into nickwrite_private.email_outbox(request_id,recipient_user_id,event_id,kind)
  select request_key,a.user_id,event_key,event_kind from public.admin_members a join auth.users u on u.id=a.user_id
  where a.user_id<>actor_id and u.email_confirmed_at is not null and u.email is not null
  on conflict(kind,event_id,recipient_user_id) do nothing;
 elsif owner_id is not null and owner_id<>actor_id then
  insert into nickwrite_private.email_outbox(request_id,recipient_user_id,event_id,kind)
  select request_key,u.id,event_key,event_kind from auth.users u where u.id=owner_id and u.email_confirmed_at is not null and u.email is not null
  on conflict(kind,event_id,recipient_user_id) do nothing;
 end if;
 return new;
end; $$;
revoke all on function nickwrite_private.enqueue_email_event() from public,anon,authenticated;
create trigger nickwrite_request_email after insert on public.support_requests for each row execute function nickwrite_private.enqueue_email_event();
create trigger nickwrite_quote_email after insert or update of status on public.quotes for each row execute function nickwrite_private.enqueue_email_event();
create trigger nickwrite_message_email after insert on public.request_messages for each row execute function nickwrite_private.enqueue_email_event();