-- Nickwrite email automation: disabled by default, private queue and service-role-only RPC.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

alter table nickwrite_private.email_outbox
  add column guest_thread_id uuid references public.guest_threads(id) on delete cascade,
  add column is_test boolean not null default false,
  add column attempt_count integer not null default 0 check (attempt_count between 0 and 3),
  add column first_attempt_at timestamptz,
  add column next_attempt_at timestamptz not null default now(),
  add column lease_until timestamptz,
  add column claim_token uuid,
  add column provider_message_id text,
  add column last_error_code text,
  alter column request_id drop not null,
  drop constraint email_outbox_kind_check;
alter table nickwrite_private.email_outbox
  add constraint email_outbox_kind_check check (kind in ('new_request','quote_offered','quote_accepted','quote_declined','new_message','status_changed','guest_inquiry')),
  add constraint email_outbox_target_check check (
    (is_test and kind='guest_inquiry' and request_id is null and guest_thread_id is null)
    or (not is_test and (
      (kind='guest_inquiry' and request_id is null and guest_thread_id is not null)
      or (kind<>'guest_inquiry' and request_id is not null and guest_thread_id is null)
    ))
  );
create index email_outbox_dispatch_idx on nickwrite_private.email_outbox(next_attempt_at,created_at) where state='pending';
create index email_outbox_lease_idx on nickwrite_private.email_outbox(lease_until) where state='sending';
create index email_outbox_guest_idx on nickwrite_private.email_outbox(guest_thread_id) where guest_thread_id is not null;
create index email_outbox_guest_hour_idx on nickwrite_private.email_outbox(recipient_user_id,created_at) where kind='guest_inquiry' and not is_test;
create index email_outbox_attempt_idx on nickwrite_private.email_outbox(first_attempt_at) where first_attempt_at is not null;

create table nickwrite_private.email_dispatch_settings (
  id boolean primary key default true check (id),
  mode text not null default 'disabled' check (mode in ('disabled','test','live')),
  live_since timestamptz,
  daily_limit integer not null default 100 check (daily_limit between 1 and 100),
  check (mode<>'live' or live_since is not null)
);
alter table nickwrite_private.email_dispatch_settings enable row level security;
revoke all on nickwrite_private.email_dispatch_settings from public,anon,authenticated,service_role;
insert into nickwrite_private.email_dispatch_settings (id) values(true);

create or replace function nickwrite_private.mirror_portal_notification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.request_id is not null and not new.is_test then
    insert into public.portal_notifications(id,recipient_user_id,request_id,kind,created_at)
    values(new.id,new.recipient_user_id,new.request_id,new.kind,new.created_at) on conflict do nothing;
  end if;
  return new;
end; $$;
revoke execute on function nickwrite_private.mirror_portal_notification() from public,anon,authenticated,service_role;

-- One alert per guest thread per active admin; cap guest alerts at ten per hour per admin.
create function nickwrite_private.enqueue_guest_email() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.sender<>'guest' then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('nickwrite-guest-email-alert'));
  insert into nickwrite_private.email_outbox(guest_thread_id,recipient_user_id,event_id,kind)
  select new.thread_id,a.user_id,new.thread_id,'guest_inquiry'
  from public.admin_members a join auth.users u on u.id=a.user_id
  where u.email_confirmed_at is not null and u.email is not null and u.deleted_at is null
    and not coalesce(u.is_anonymous,false)
    and not exists(select 1 from nickwrite_private.email_outbox e where e.kind='guest_inquiry' and e.event_id=new.thread_id and e.recipient_user_id=a.user_id)
    and (select count(*) from nickwrite_private.email_outbox e where e.kind='guest_inquiry' and not e.is_test and e.recipient_user_id=a.user_id and e.created_at>=clock_timestamp()-interval '1 hour')<10
  on conflict(kind,event_id,recipient_user_id) do nothing;
  return new;
end; $$;
revoke execute on function nickwrite_private.enqueue_guest_email() from public,anon,authenticated,service_role;
create trigger nickwrite_guest_email after insert on public.guest_messages
for each row execute function nickwrite_private.enqueue_guest_email();

-- A dispatcher may only claim rows after rechecking the current verified recipient and membership.
create function nickwrite_private.email_recipient_allowed(p_kind text,p_recipient uuid,p_owner uuid,p_is_test boolean)
returns boolean language sql stable security invoker set search_path='' as $$
  select exists (
    select 1 from auth.users u where u.id=p_recipient and u.email_confirmed_at is not null
      and u.email is not null and u.email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      and char_length(u.email)<=254 and u.deleted_at is null and not coalesce(u.is_anonymous,false)
      and (u.banned_until is null or u.banned_until<=now())
      and (
        ((p_is_test or p_kind in ('new_request','guest_inquiry','quote_accepted','quote_declined')) and exists(select 1 from public.admin_members a where a.user_id=u.id))
        or (not p_is_test and p_kind in ('quote_offered','status_changed') and u.id=p_owner)
        or (not p_is_test and p_kind='new_message' and (u.id=p_owner or exists(select 1 from public.admin_members a where a.user_id=u.id)))
      )
  );
$$;
revoke all on function nickwrite_private.email_recipient_allowed(text,uuid,uuid,boolean) from public,anon,authenticated,service_role;

create function nickwrite_private.claim_email_batch()
returns table (job_id uuid, lease_token uuid, event_kind text, recipient_email text, staff_recipient boolean, request_reference bigint, test_job boolean)
language plpgsql security definer set search_path='' as $$
declare cfg nickwrite_private.email_dispatch_settings%rowtype; remaining integer;
begin
  if current_setting('role',true) is distinct from 'service_role' then raise exception 'forbidden' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('nickwrite-email-claim'));
  select * into cfg from nickwrite_private.email_dispatch_settings where id=true;
  if cfg.mode not in ('test','live') then return; end if;
  update nickwrite_private.email_outbox e set state='failed',last_error_code='lease_expired_delivery_unknown',lease_until=null,claim_token=null
    where e.state='sending' and e.lease_until<=clock_timestamp();
  update nickwrite_private.email_outbox e set state='skipped',last_error_code='stale_or_ineligible'
    where e.state='pending' and ((cfg.mode='test' and e.is_test) or (cfg.mode='live' and not e.is_test))
      and (e.created_at < clock_timestamp()-interval '24 hours'
        or (cfg.mode='live' and e.created_at<cfg.live_since)
        or not nickwrite_private.email_recipient_allowed(e.kind,e.recipient_user_id,(select r.user_id from public.support_requests r where r.id=e.request_id),e.is_test));
  select greatest(0,cfg.daily_limit-count(*)::integer) into remaining
    from nickwrite_private.email_outbox e where e.first_attempt_at>=clock_timestamp()-interval '24 hours';
  if remaining=0 then return; end if;
  return query
  with picked as (
    select e.id from nickwrite_private.email_outbox e
    where e.state='pending' and e.attempt_count<3 and e.next_attempt_at<=clock_timestamp()
      and ((cfg.mode='test' and e.is_test) or (cfg.mode='live' and not e.is_test and e.created_at>=cfg.live_since))
    order by e.next_attempt_at,e.created_at,e.id
    limit least(5,remaining) for update skip locked
  ), claimed as (
    update nickwrite_private.email_outbox e set state='sending',attempt_count=e.attempt_count+1,
      first_attempt_at=coalesce(e.first_attempt_at,clock_timestamp()),lease_until=clock_timestamp()+interval '3 minutes',
      claim_token=gen_random_uuid(),last_error_code=null
    from picked p where e.id=p.id returning e.*
  )
  select c.id,c.claim_token,c.kind,u.email,
    exists(select 1 from public.admin_members a where a.user_id=c.recipient_user_id),
    r.request_number,c.is_test
  from claimed c join auth.users u on u.id=c.recipient_user_id left join public.support_requests r on r.id=c.request_id;
end; $$;
revoke all on function nickwrite_private.claim_email_batch() from public,anon,authenticated,service_role;
grant usage on schema nickwrite_private to service_role;
grant execute on function nickwrite_private.claim_email_batch() to service_role;

create function nickwrite_private.finish_email_job(p_job uuid,p_token uuid,p_outcome text,p_provider_id text,p_error text)
returns boolean language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
  if current_setting('role',true) is distinct from 'service_role' then raise exception 'forbidden' using errcode='42501'; end if;
  if p_outcome is null or p_outcome not in ('sent','retry','failed') or (p_outcome='sent' and (p_provider_id is null or length(p_provider_id) not between 1 and 500))
    or (p_outcome<>'sent' and (p_error is null or p_error !~ '^[a-z0-9_]{1,80}$'))
    or (p_outcome='retry' and p_error<>'provider_429') then return false; end if;
  update nickwrite_private.email_outbox e set
    state=case when p_outcome='sent' then 'sent' when p_outcome='retry' and e.attempt_count<3 then 'pending' else 'failed' end,
    provider_message_id=case when p_outcome='sent' then p_provider_id else null end,
    sent_at=case when p_outcome='sent' then clock_timestamp() else null end,
    next_attempt_at=case when p_outcome='retry' then clock_timestamp()+make_interval(mins=>2*e.attempt_count) else e.next_attempt_at end,
    last_error_code=case when p_outcome='sent' then null else p_error end,
    lease_until=null,claim_token=null
  where e.id=p_job and e.claim_token=p_token and e.state='sending' and e.lease_until>clock_timestamp();
  get diagnostics changed=row_count; return changed=1;
end; $$;
revoke all on function nickwrite_private.finish_email_job(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function nickwrite_private.finish_email_job(uuid,uuid,text,text,text) to service_role;

-- Public PostgREST wrappers are invokers, executable solely by the backend service role.
create function public.nickwrite_claim_email_batch()
returns table (job_id uuid,lease_token uuid,event_kind text,recipient_email text,staff_recipient boolean,request_reference bigint,test_job boolean)
language sql security invoker set search_path='' as $$ select * from nickwrite_private.claim_email_batch(); $$;
revoke all on function public.nickwrite_claim_email_batch() from public,anon,authenticated,service_role;
grant execute on function public.nickwrite_claim_email_batch() to service_role;
create function public.nickwrite_finish_email_job(p_job uuid,p_token uuid,p_outcome text,p_provider_id text,p_error text)
returns boolean language sql security invoker set search_path='' as $$ select nickwrite_private.finish_email_job(p_job,p_token,p_outcome,p_provider_id,p_error); $$;
revoke all on function public.nickwrite_finish_email_job(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.nickwrite_finish_email_job(uuid,uuid,text,text,text) to service_role;

-- Generate the cron credential inside Vault; the plaintext never leaves the database except in the invocation header.
do $$ begin
  if not exists(select 1 from vault.secrets where name='nickwrite_notification_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'nickwrite_notification_cron_secret','Nickwrite scheduled dispatcher authentication');
  end if;
end; $$;

create function nickwrite_private.invoke_email_dispatcher() returns bigint
language plpgsql security invoker set search_path='' as $$
declare cfg nickwrite_private.email_dispatch_settings%rowtype; token text; request_id bigint;
begin
  select * into cfg from nickwrite_private.email_dispatch_settings where id=true;
  if cfg.mode not in ('test','live') then return null; end if;
  if not exists(select 1 from nickwrite_private.email_outbox e
    where (e.state='sending' and e.lease_until<=clock_timestamp())
      or (e.state='pending' and e.next_attempt_at<=clock_timestamp() and ((cfg.mode='test' and e.is_test) or (cfg.mode='live' and not e.is_test)))) then return null; end if;
  if (select count(*) from nickwrite_private.email_outbox e where e.first_attempt_at>=clock_timestamp()-interval '24 hours')>=cfg.daily_limit then return null; end if;
  select decrypted_secret into token from vault.decrypted_secrets where name='nickwrite_notification_cron_secret';
  if token is null then raise exception 'missing dispatch credential'; end if;
  select net.http_post(
    url:='https://ekswjsioayfdsxetggfb.supabase.co/functions/v1/nickwrite-notification-dispatcher',
    headers:=jsonb_build_object('Content-Type','application/json','x-nickwrite-cron-secret',token),
    body:='{"action":"dispatch"}'::jsonb,timeout_milliseconds:=90000
  ) into request_id;
  return request_id;
end; $$;
revoke all on function nickwrite_private.invoke_email_dispatcher() from public,anon,authenticated,service_role;

-- Scheduling is intentionally separate, after the dispatcher and security tests have passed.
