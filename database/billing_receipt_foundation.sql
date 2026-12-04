alter table public.quotes add constraint quotes_receipt_match_key unique(id,amount_cents,currency,status);
create table public.payment_receipts (
 id uuid primary key default gen_random_uuid(),
 quote_id uuid not null unique,
 amount_cents integer not null check(amount_cents between 100 and 1000000),
 currency text not null check(currency='USD'),
 quote_status text not null default 'accepted' check(quote_status='accepted'),
 provider text not null check(provider in ('paypal','paystack')),
 provider_reference text not null check(char_length(btrim(provider_reference)) between 1 and 200),
 paid_at timestamptz not null,
 created_at timestamptz not null default now(),
 unique(provider,provider_reference),
 foreign key(quote_id,amount_cents,currency,quote_status) references public.quotes(id,amount_cents,currency,status) on delete restrict
);
alter table public.payment_receipts enable row level security;
revoke all on public.payment_receipts from public,anon,authenticated;
grant select(id,quote_id,amount_cents,currency,provider,paid_at) on public.payment_receipts to authenticated;
grant all on public.payment_receipts to service_role;
create policy payment_receipts_participant_read on public.payment_receipts for select to authenticated using(exists(select 1 from public.quotes q join public.support_requests r on r.id=q.request_id where q.id=quote_id and (r.user_id=(select auth.uid()) or exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())))));
create view public.billing_items with (security_invoker=true) as
select q.id as quote_id,q.request_id,r.user_id,r.title,r.status as request_status,q.amount_cents,q.currency,q.created_at as quoted_at,p.id as receipt_id,p.provider,p.paid_at
from public.quotes q join public.support_requests r on r.id=q.request_id left join public.payment_receipts p on p.quote_id=q.id
where q.status='accepted';
revoke all on public.billing_items from public,anon,authenticated;
grant select on public.billing_items to authenticated;
grant select on public.billing_items to service_role;