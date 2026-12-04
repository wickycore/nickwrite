create table public.message_reads (
 request_id uuid not null references public.support_requests(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 last_read_at timestamptz not null,
 primary key(request_id,user_id)
);
create index message_reads_user_idx on public.message_reads(user_id);
alter table public.message_reads enable row level security;
revoke all on public.message_reads from public,anon,authenticated;
grant select on public.message_reads to authenticated;
grant insert(request_id,last_read_at),update(last_read_at) on public.message_reads to authenticated;
grant all on public.message_reads to service_role;
create policy message_reads_own_select on public.message_reads for select to authenticated using (user_id=(select auth.uid()));
create policy message_reads_own_insert on public.message_reads for insert to authenticated with check(user_id=(select auth.uid()) and last_read_at<=now() and exists(select 1 from public.support_requests r where r.id=request_id));
create policy message_reads_own_update on public.message_reads for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and last_read_at<=now() and exists(select 1 from public.support_requests r where r.id=request_id));
create view public.request_unread_counts with (security_invoker=true) as
select r.id as request_id,count(m.id) as unread_count,max(m.created_at) as latest_unread_at
from public.support_requests r
left join public.message_reads mr on mr.request_id=r.id and mr.user_id=(select auth.uid())
left join public.request_messages m on m.request_id=r.id and m.sender_id<>(select auth.uid()) and m.created_at>coalesce(mr.last_read_at,'-infinity'::timestamptz)
group by r.id;
revoke all on public.request_unread_counts from public,anon,authenticated;
grant select on public.request_unread_counts to authenticated;
create function public.mark_request_read(p_request_id uuid,p_seen_at timestamptz) returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or p_seen_at is null or p_seen_at>now() or not exists(select 1 from public.support_requests r where r.id=p_request_id) then raise exception 'Invalid conversation'; end if;
 insert into public.message_reads(request_id,last_read_at) values(p_request_id,p_seen_at)
 on conflict(request_id,user_id) do update set last_read_at=greatest(public.message_reads.last_read_at,excluded.last_read_at);
end; $$;
revoke all on function public.mark_request_read(uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.mark_request_read(uuid,timestamptz) to authenticated;