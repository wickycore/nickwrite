create table public.quotes (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique references public.support_requests(id) on delete cascade,
 amount_cents integer not null check (amount_cents between 100 and 1000000),
 currency text not null default 'USD' check (currency='USD'),
 scope text not null check (char_length(btrim(scope)) between 1 and 3000),
 status text not null default 'offered' check (status in ('offered','accepted','declined')),
 created_at timestamptz not null default now()
);
alter table public.quotes enable row level security;
revoke all on public.quotes from public,anon,authenticated;
grant select on public.quotes to authenticated;
grant insert (request_id,amount_cents,scope) on public.quotes to authenticated;
grant update (status) on public.quotes to authenticated;
grant all on public.quotes to service_role;
create policy quotes_owner_read on public.quotes for select to authenticated using (exists (select 1 from public.support_requests r where r.id=request_id and r.user_id=(select auth.uid())));
create policy quotes_admin_read on public.quotes for select to authenticated using (exists (select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy quotes_admin_issue on public.quotes for insert to authenticated with check (status='offered' and exists (select 1 from public.admin_members a where a.user_id=(select auth.uid())) and exists (select 1 from public.support_requests r where r.id=request_id and r.status in ('submitted','reviewing','quoted')));
create policy quotes_customer_decide on public.quotes for update to authenticated using (status='offered' and exists (select 1 from public.support_requests r where r.id=request_id and r.user_id=(select auth.uid()) and r.status not in ('cancelled','completed'))) with check (status in ('accepted','declined') and exists (select 1 from public.support_requests r where r.id=request_id and r.user_id=(select auth.uid()) and r.status not in ('cancelled','completed')));
