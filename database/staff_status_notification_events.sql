-- Staff status changes feed the existing private email outbox and in-app notifications.
-- No delivery worker or schedule is enabled by this migration.
alter table nickwrite_private.email_outbox drop constraint email_outbox_kind_check;
alter table nickwrite_private.email_outbox add constraint email_outbox_kind_check check(kind in ('new_request','quote_offered','quote_accepted','quote_declined','new_message','status_changed'));
alter table public.portal_notifications drop constraint portal_notifications_kind_check;
alter table public.portal_notifications add constraint portal_notifications_kind_check check(kind in ('new_request','quote_offered','quote_accepted','quote_declined','new_message','status_changed'));
create or replace function nickwrite_private.enqueue_status_notification()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.kind <> 'status_changed' or new.previous_status is not distinct from new.new_status or auth.uid() is null then return new; end if;
 if not exists(select 1 from public.admin_members a where a.user_id=auth.uid()) then return new; end if;
 insert into nickwrite_private.email_outbox(request_id,recipient_user_id,event_id,kind)
 select r.id,u.id,new.id,'status_changed'
 from public.support_requests r join auth.users u on u.id=r.user_id
 where r.id=new.request_id and u.id<>auth.uid() and u.email_confirmed_at is not null and u.email is not null and u.deleted_at is null and not coalesce(u.is_anonymous,false)
 on conflict(kind,event_id,recipient_user_id) do nothing;
 return new;
end;$$;
revoke all on function nickwrite_private.enqueue_status_notification() from public,anon,authenticated;
create trigger request_status_notification after insert on public.request_activity for each row execute function nickwrite_private.enqueue_status_notification();
