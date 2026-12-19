create or replace function nickwrite_private.claim_email_batch()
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
  select c.id,c.claim_token,c.kind,u.email::text,
    exists(select 1 from public.admin_members a where a.user_id=c.recipient_user_id),
    r.request_number,c.is_test
  from claimed c join auth.users u on u.id=c.recipient_user_id left join public.support_requests r on r.id=c.request_id;
end; $$;
