alter table public.support_requests add column request_number bigint generated always as identity unique;
create table public.request_activity (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.support_requests(id) on delete cascade,
 kind text not null check(kind in ('request_created','status_changed','quote_offered','quote_accepted','quote_declined')),
 previous_status text,
 new_status text,
 created_at timestamptz not null default clock_timestamp()
);
create index request_activity_thread_idx on public.request_activity(request_id,created_at desc,id);
alter table public.request_activity enable row level security;
revoke all on public.request_activity from public,anon,authenticated;
grant select on public.request_activity to authenticated;
grant all on public.request_activity to service_role;
create policy request_activity_participant_read on public.request_activity for select to authenticated using(exists(select 1 from public.support_requests r where r.id=request_id and (r.user_id=(select auth.uid()) or exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())))));
insert into public.request_activity(request_id,kind,new_status,created_at) select id,'request_created',null,created_at from public.support_requests;
insert into public.request_activity(request_id,kind,created_at) select request_id,'quote_offered',created_at from public.quotes;
create function nickwrite_private.record_request_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_TABLE_NAME='support_requests' then
  if TG_OP='INSERT' then insert into public.request_activity(request_id,kind) values(new.id,'request_created');
  elsif old.status is distinct from new.status then insert into public.request_activity(request_id,kind,previous_status,new_status) values(new.id,'status_changed',old.status,new.status);
  end if;
 elsif TG_TABLE_NAME='quotes' then
  if TG_OP='INSERT' then insert into public.request_activity(request_id,kind) values(new.request_id,'quote_offered');
  elsif old.status='offered' and new.status in ('accepted','declined') then insert into public.request_activity(request_id,kind) values(new.request_id,'quote_'||new.status);
  end if;
 end if;
 return new;
end; $$;
revoke all on function nickwrite_private.record_request_activity() from public,anon,authenticated;
create trigger request_activity_changes after insert or update of status on public.support_requests for each row execute function nickwrite_private.record_request_activity();
create trigger quote_activity_changes after insert or update of status on public.quotes for each row execute function nickwrite_private.record_request_activity();