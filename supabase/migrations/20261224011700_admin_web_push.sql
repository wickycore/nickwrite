-- Empty-payload Web Push. Store device endpoints only in the private schema.
create table nickwrite_private.push_devices(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.admin_members(user_id) on delete cascade,
 endpoint text not null unique check(length(endpoint) between 40 and 1800 and
 endpoint ~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|web[.]push[.]apple[.]com)/[a-zA-Z0-9_:./-]+$'),
 tested_at timestamptz
);
create table nickwrite_private.push_calls(
 token_hash bytea primary key, expires_at timestamptz not null,
 owner_id uuid references public.admin_members(user_id) on delete cascade,
 device_id uuid references nickwrite_private.push_devices(id) on delete cascade
);
revoke all on nickwrite_private.push_devices,nickwrite_private.push_calls from public,anon,authenticated;
create function nickwrite_private.invoke_push(p_owner uuid,p_device uuid default null) returns bigint
language plpgsql security definer set search_path='' as $$
declare t text:=encode(extensions.gen_random_bytes(32),'hex');
begin
 delete from nickwrite_private.push_calls where expires_at<now();
 insert into nickwrite_private.push_calls values(extensions.digest(t,'sha256'),now()+interval '2 minutes',p_owner,p_device);
 return net.http_post(url:='https://ekswjsioayfdsxetggfb.supabase.co/functions/v1/inquiry-push',
  headers:=jsonb_build_object('Content-Type','application/json','x-inquiry-token',t),body:='{}'::jsonb,timeout_milliseconds:=25000);
end;$$;
create function public.setup_inquiry_push(p_keys jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from vault.secrets where name='nickwrite_vapid') then
  perform vault.create_secret(p_keys::text,'nickwrite_vapid');
 end if;
 return true;
end;$$;
create function public.take_inquiry_push(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare job nickwrite_private.push_calls; keys jsonb; devices jsonb;
begin
 delete from nickwrite_private.push_calls where token_hash=extensions.digest(p_token,'sha256') and expires_at>now() returning * into job;
 if not found then return null; end if;
 select decrypted_secret::jsonb into keys from vault.decrypted_secrets where name='nickwrite_vapid';
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'endpoint',endpoint)),'[]'::jsonb) into devices
 from nickwrite_private.push_devices where owner_id=job.owner_id and (job.device_id is null or job.device_id=id);
 return jsonb_build_object('setup',job.owner_id is null,'keys',keys,'devices',devices);
end;$$;
create function public.expire_inquiry_push(p_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin delete from nickwrite_private.push_devices where id=p_id; return found; end;$$;
revoke all on function nickwrite_private.invoke_push(uuid,uuid),public.setup_inquiry_push(jsonb),public.take_inquiry_push(text),public.expire_inquiry_push(uuid) from public,anon,authenticated;
grant execute on function public.setup_inquiry_push(jsonb),public.take_inquiry_push(text),public.expire_inquiry_push(uuid) to service_role;

create function public.admin_push_device(p_action text,p_endpoint text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); device uuid; pub text;
begin
 if not exists(select 1 from public.admin_members where user_id=u) then raise exception 'Admin required'; end if;
 perform pg_advisory_xact_lock(hashtext('push'||u::text));
 select id into device from nickwrite_private.push_devices where owner_id=u and endpoint=p_endpoint;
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
  perform nickwrite_private.invoke_push(u,device);
 end if;
 return jsonb_build_object('enabled',device is not null,'key',pub);
end;$$;
revoke all on function public.admin_push_device(text,text) from public,anon;
grant execute on function public.admin_push_device(text,text) to authenticated;

create function nickwrite_private.notify_inquiry_push() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from nickwrite_private.push_devices where owner_id=new.recipient_id) then
  perform nickwrite_private.invoke_push(new.recipient_id);
 end if;
 return new;
exception when others then
 raise warning 'Push unavailable. Dashboard alert retained.';
 return new;
end;$$;
revoke all on function nickwrite_private.notify_inquiry_push() from public,anon,authenticated;
create trigger dispatch_inquiry_push after insert or update of revision on public.admin_inquiry_alerts
 for each row when (not new.dismissed) execute function nickwrite_private.notify_inquiry_push();
