create table public.portal_notifications(
 id uuid primary key,
 recipient_user_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null references public.support_requests(id) on delete cascade,
 kind text not null check(kind in ('new_request','quote_offered','quote_accepted','quote_declined','new_message')),
 created_at timestamptz not null,
 read_at timestamptz
);
create index portal_notifications_user_idx on public.portal_notifications(recipient_user_id,created_at desc);
alter table public.portal_notifications enable row level security;
revoke all on public.portal_notifications from public,anon,authenticated;
grant select on public.portal_notifications to authenticated;
grant update(read_at) on public.portal_notifications to authenticated;
grant all on public.portal_notifications to service_role;
create policy notifications_own_read on public.portal_notifications for select to authenticated using(recipient_user_id=(select auth.uid()) and exists(select 1 from public.support_requests r where r.id=request_id));
create policy notifications_own_mark on public.portal_notifications for update to authenticated using(recipient_user_id=(select auth.uid()) and exists(select 1 from public.support_requests r where r.id=request_id)) with check(recipient_user_id=(select auth.uid()) and read_at is not null and read_at<=now() and exists(select 1 from public.support_requests r where r.id=request_id));
insert into public.portal_notifications(id,recipient_user_id,request_id,kind,created_at) select id,recipient_user_id,request_id,kind,created_at from nickwrite_private.email_outbox on conflict do nothing;
create function nickwrite_private.mirror_portal_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.portal_notifications(id,recipient_user_id,request_id,kind,created_at) values(new.id,new.recipient_user_id,new.request_id,new.kind,new.created_at) on conflict do nothing;
 return new;
end; $$;
revoke all on function nickwrite_private.mirror_portal_notification() from public,anon,authenticated;
create trigger portal_notification_from_outbox after insert on nickwrite_private.email_outbox for each row execute function nickwrite_private.mirror_portal_notification();
create function public.admin_business_metrics() returns jsonb language plpgsql security invoker set search_path='' as $$
declare output jsonb;
begin
 if not exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())) then raise exception 'Administrator access required'; end if;
 select jsonb_build_object(
 'requests',(select count(*) from public.support_requests),
 'active',(select count(*) from public.support_requests where status not in ('completed','cancelled')),
 'completed',(select count(*) from public.support_requests where status='completed'),
 'customers',(select count(distinct user_id) from public.support_requests),
 'quotes',(select count(*) from public.quotes),
 'accepted',(select count(*) from public.quotes where status='accepted'),
 'accepted_cents',(select coalesce(sum(amount_cents),0) from public.quotes where status='accepted'),
 'received_cents',(select coalesce(sum(amount_cents),0) from public.payment_receipts),
 'guest_threads',(select count(*) from public.guest_threads),
 'guest_open',(select count(*) from public.guest_threads where status='open' and expires_at>now()),
 'services',(select coalesce(jsonb_agg(to_jsonb(s) order by s.total desc),'[]'::jsonb) from (select service,count(*) as total from public.support_requests group by service) s),
 'daily',(select coalesce(jsonb_agg(to_jsonb(s) order by s.day),'[]'::jsonb) from (select (created_at at time zone 'UTC')::date as day,count(*) as total from public.support_requests where created_at>=now()-interval '30 days' group by 1) s)
 ) into output;
 return output;
end; $$;
revoke all on function public.admin_business_metrics() from public,anon,authenticated;
grant execute on function public.admin_business_metrics() to authenticated;
