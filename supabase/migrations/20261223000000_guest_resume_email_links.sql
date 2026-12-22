-- v0.35: new guest threads only. Existing expiry dates are unchanged.
alter table public.guest_threads alter column expires_at set default (now() + interval '7 days');

-- Service-only adapter for the existing leased email claim. No change to queue,
-- recipient checks, limits, retries or original RPC. The public wrapper is invoker-only.
create or replace function nickwrite_private.claim_email_batch_v2()
returns table(job_id uuid, lease_token uuid, event_kind text, recipient_email text, staff_recipient boolean, request_reference bigint, test_job boolean, request_id uuid, guest_thread_id uuid)
language plpgsql security definer set search_path to '' as $$
begin
 if current_setting('role',true) is distinct from 'service_role' then raise exception 'forbidden' using errcode='42501'; end if;
 return query
 select c.job_id,c.lease_token,c.event_kind,c.recipient_email,c.staff_recipient,c.request_reference,c.test_job,e.request_id,e.guest_thread_id
 from nickwrite_private.claim_email_batch() c
 join nickwrite_private.email_outbox e on e.id=c.job_id;
end; $$;
revoke all on function nickwrite_private.claim_email_batch_v2() from public, anon, authenticated;
grant execute on function nickwrite_private.claim_email_batch_v2() to service_role;
create or replace function public.nickwrite_claim_email_batch_v2()
returns table(job_id uuid, lease_token uuid, event_kind text, recipient_email text, staff_recipient boolean, request_reference bigint, test_job boolean, request_id uuid, guest_thread_id uuid)
language sql security invoker set search_path to '' as $$ select * from nickwrite_private.claim_email_batch_v2(); $$;
revoke all on function public.nickwrite_claim_email_batch_v2() from public, anon, authenticated;
grant execute on function public.nickwrite_claim_email_batch_v2() to service_role;
