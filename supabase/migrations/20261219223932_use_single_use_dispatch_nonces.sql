-- Network queue on hosted Supabase has managed grants; never place a reusable credential in it.
create table nickwrite_private.email_dispatch_nonces (
  token_hash bytea primary key,
  expires_at timestamptz not null
);
alter table nickwrite_private.email_dispatch_nonces enable row level security;
revoke all on nickwrite_private.email_dispatch_nonces from public,anon,authenticated,service_role;
create index email_dispatch_nonce_expiry_idx on nickwrite_private.email_dispatch_nonces(expires_at);

create function nickwrite_private.consume_email_dispatch_nonce(p_nonce text) returns boolean
language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
 if current_setting('role',true) is distinct from 'service_role' then raise exception 'forbidden' using errcode='42501'; end if;
 if p_nonce is null or p_nonce !~ '^[a-f0-9]{64}$' then return false; end if;
 delete from nickwrite_private.email_dispatch_nonces n
 where n.token_hash=extensions.digest(p_nonce,'sha256') and n.expires_at>clock_timestamp();
 get diagnostics changed=row_count;
 return changed=1;
end; $$;
revoke all on function nickwrite_private.consume_email_dispatch_nonce(text) from public,anon,authenticated,service_role;
grant execute on function nickwrite_private.consume_email_dispatch_nonce(text) to service_role;
create function public.nickwrite_consume_email_dispatch_nonce(p_nonce text) returns boolean
language sql security invoker set search_path='' as $$ select nickwrite_private.consume_email_dispatch_nonce(p_nonce); $$;
revoke all on function public.nickwrite_consume_email_dispatch_nonce(text) from public,anon,authenticated,service_role;
grant execute on function public.nickwrite_consume_email_dispatch_nonce(text) to service_role;

create or replace function nickwrite_private.invoke_email_dispatcher() returns bigint
language plpgsql security invoker set search_path='' as $$
declare cfg nickwrite_private.email_dispatch_settings%rowtype; token text; request_id bigint;
begin
  select * into cfg from nickwrite_private.email_dispatch_settings where id=true;
  if cfg.mode not in ('test','live') then return null; end if;
  if not exists(select 1 from nickwrite_private.email_outbox e
    where (e.state='sending' and e.lease_until<=clock_timestamp())
      or (e.state='pending' and e.next_attempt_at<=clock_timestamp() and ((cfg.mode='test' and e.is_test) or (cfg.mode='live' and not e.is_test)))) then return null; end if;
  if (select count(*) from nickwrite_private.email_outbox e where e.first_attempt_at>=clock_timestamp()-interval '24 hours')>=cfg.daily_limit then return null; end if;
  delete from nickwrite_private.email_dispatch_nonces where expires_at<=clock_timestamp();
  token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into nickwrite_private.email_dispatch_nonces(token_hash,expires_at) values(extensions.digest(token,'sha256'),clock_timestamp()+interval '2 minutes');
  select net.http_post(
    url:='https://ekswjsioayfdsxetggfb.supabase.co/functions/v1/nickwrite-notification-dispatcher',
    headers:=jsonb_build_object('Content-Type','application/json','x-nickwrite-dispatch-nonce',token),
    body:='{"action":"dispatch"}'::jsonb,timeout_milliseconds:=90000
  ) into request_id;
  return request_id;
end; $$;
revoke all on function nickwrite_private.invoke_email_dispatcher() from public,anon,authenticated,service_role;


