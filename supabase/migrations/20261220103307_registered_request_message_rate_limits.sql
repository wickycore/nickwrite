-- Rate-limit registered submissions at the database boundary, including direct REST calls.
create or replace function nickwrite_private.guard_request_rate()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and auth.uid() is distinct from new.user_id then
   raise exception using errcode='42501',message='Request owner mismatch';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('nickwrite:request:'||new.user_id::text, 911));
 if (select count(*) from public.support_requests r where r.user_id=new.user_id and r.created_at>pg_catalog.now()-interval '1 hour')>=10
 or (select count(*) from public.support_requests r where r.user_id=new.user_id and r.created_at>pg_catalog.now()-interval '1 day')>=50 then
   raise exception using errcode='PT429',message='Too many support requests. Please wait before creating another request.';
 end if;
 return new;
end;
$$;
revoke all on function nickwrite_private.guard_request_rate() from public,anon,authenticated;
create trigger nickwrite_guard_request_rate before insert on public.support_requests
for each row execute function nickwrite_private.guard_request_rate();

create or replace function nickwrite_private.guard_message_rate()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and auth.uid() is distinct from new.sender_id then
   raise exception using errcode='42501',message='Message sender mismatch';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('nickwrite:message:'||new.sender_id::text, 911));
 if (select count(*) from public.request_messages m where m.sender_id=new.sender_id and m.created_at>pg_catalog.now()-interval '1 minute')>=30
 or (select count(*) from public.request_messages m where m.sender_id=new.sender_id and m.created_at>pg_catalog.now()-interval '1 day')>=500 then
   raise exception using errcode='PT429',message='Too many messages. Please wait before sending another message.';
 end if;
 return new;
end;
$$;
revoke all on function nickwrite_private.guard_message_rate() from public,anon,authenticated;
create trigger nickwrite_guard_message_rate before insert on public.request_messages
for each row execute function nickwrite_private.guard_message_rate();
create index request_messages_sender_created_idx on public.request_messages(sender_id,created_at desc);


