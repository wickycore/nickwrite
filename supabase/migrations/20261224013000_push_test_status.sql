alter table nickwrite_private.push_devices add column test_request_id bigint;
create or replace function public.admin_push_device(p_action text,p_endpoint text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); device uuid; pub text; outcome text;
begin
 if not exists(select 1 from public.admin_members where user_id=u) then raise exception 'Admin required'; end if;
 perform pg_advisory_xact_lock(hashtext('push'||u::text));
 select id into device from nickwrite_private.push_devices where owner_id=u and endpoint=p_endpoint;
 -- Only look up the last test for this admin's endpoint. Never return HTTP bodies.
 if p_action='result' then
  if device is null then return jsonb_build_object('outcome','unregistered'); end if;
  select case
   when d.test_request_id is null then 'unknown'
   when r.id is null and d.tested_at>now()-interval '30 seconds' then 'pending'
   when r.id is null or r.timed_out or r.error_msg is not null then 'unknown'
   when r.status_code=200 and r.content='{"sent":1}' then 'accepted'
   else 'failed' end into outcome
  from nickwrite_private.push_devices d left join net._http_response r on r.id=d.test_request_id
  where d.id=device;
  return jsonb_build_object('outcome',outcome);
 end if;
 if p_action='disable' then
  delete from nickwrite_private.push_devices where owner_id=u and endpoint=p_endpoint;
  return jsonb_build_object('enabled',false);
 end if;
 select decrypted_secret::jsonb->>'publicKey' into pub from vault.decrypted_secrets where name='nickwrite_vapid';
 if pub is null then raise exception 'Push unavailable'; end if;
 if p_action='enable' and device is null then
  if (select count(*) from nickwrite_private.push_devices where owner_id=u)>=8 then raise exception 'Device limit'; end if;
  insert into nickwrite_private.push_devices(owner_id,endpoint) values(u,p_endpoint) returning id into device;
 elsif p_action='test' then
  update nickwrite_private.push_devices set tested_at=now() where id=device and (tested_at is null or tested_at<now()-interval '30 seconds');
  if not found then raise exception 'Test unavailable'; end if;
  update nickwrite_private.push_devices set test_request_id=nickwrite_private.invoke_push(u,device) where id=device;
 end if;
 return jsonb_build_object('enabled',device is not null,'key',pub);
end;$$;
revoke all on function public.admin_push_device(text,text) from public,anon;
grant execute on function public.admin_push_device(text,text) to authenticated;

