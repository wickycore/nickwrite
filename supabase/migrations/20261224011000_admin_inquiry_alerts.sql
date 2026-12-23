-- Keep one alert per admin and conversation. Do not copy message content.
create table public.admin_inquiry_alerts (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.admin_members(user_id) on delete cascade,
  guest_id uuid references public.guest_threads(id) on delete cascade,
  request_id uuid references public.support_requests(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  received_at timestamptz not null default clock_timestamp(),
  dismissed boolean not null default false,
  check (num_nonnulls(guest_id,request_id)=1),
  unique(recipient_id,guest_id),
  unique(recipient_id,request_id)
);
create index inquiry_alert_pending on public.admin_inquiry_alerts(recipient_id,received_at desc) where not dismissed;
alter table public.admin_inquiry_alerts enable row level security;
revoke all on public.admin_inquiry_alerts from public,anon,authenticated;
grant select,update(dismissed) on public.admin_inquiry_alerts to authenticated;
create policy own_inquiry_alerts on public.admin_inquiry_alerts for select to authenticated
  using (recipient_id=(select auth.uid()) and exists(select 1 from public.admin_members where user_id=(select auth.uid())));
create policy dismiss_own_inquiry on public.admin_inquiry_alerts for update to authenticated
  using (recipient_id=(select auth.uid()) and exists(select 1 from public.admin_members where user_id=(select auth.uid())))
  with check (dismissed and recipient_id=(select auth.uid()));

create function nickwrite_private.raise_inquiry_alert() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='guest_messages' then
    insert into public.admin_inquiry_alerts(recipient_id,guest_id)
      select user_id,new.thread_id from public.admin_members
      on conflict(recipient_id,guest_id) do update
        set revision=excluded.revision,received_at=excluded.received_at,dismissed=false;
  else
    insert into public.admin_inquiry_alerts(recipient_id,request_id)
      select a.user_id,new.request_id from public.admin_members a
      join public.support_requests r on r.id=new.request_id
      where a.user_id=new.recipient_user_id and a.user_id<>r.user_id
      on conflict(recipient_id,request_id) do update
        set revision=excluded.revision,received_at=excluded.received_at,dismissed=false;
  end if;
  return new;
end;
$$;
revoke all on function nickwrite_private.raise_inquiry_alert() from public,anon,authenticated;
create trigger guest_inquiry_alert after insert on public.guest_messages
  for each row when (new.sender='guest') execute function nickwrite_private.raise_inquiry_alert();
create trigger registered_inquiry_alert after insert on public.portal_notifications
  for each row when (new.kind in ('new_request','new_message')) execute function nickwrite_private.raise_inquiry_alert();
alter publication supabase_realtime add table public.admin_inquiry_alerts;
