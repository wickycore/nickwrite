create table public.request_messages (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.support_requests(id) on delete cascade,
 sender_id uuid not null default auth.uid() references auth.users(id),
 body text not null check (char_length(btrim(body)) between 1 and 3000),
 created_at timestamptz not null default now()
);
create index request_messages_thread_idx on public.request_messages(request_id,created_at desc,id desc);
create index request_messages_sender_idx on public.request_messages(sender_id);
alter table public.request_messages enable row level security;
revoke all on public.request_messages from public,anon,authenticated;
grant select on public.request_messages to authenticated;
grant insert (request_id,body) on public.request_messages to authenticated;
grant all on public.request_messages to service_role;
create policy messages_participant_read on public.request_messages for select to authenticated using (
 exists (select 1 from public.support_requests r where r.id=request_id and (r.user_id=(select auth.uid()) or exists (select 1 from public.admin_members a where a.user_id=(select auth.uid()))))
);
create policy messages_participant_send on public.request_messages for insert to authenticated with check (
 sender_id=(select auth.uid()) and exists (select 1 from public.support_requests r where r.id=request_id and r.status not in ('completed','cancelled') and (r.user_id=(select auth.uid()) or exists (select 1 from public.admin_members a where a.user_id=(select auth.uid()))))
);
alter publication supabase_realtime add table public.request_messages;