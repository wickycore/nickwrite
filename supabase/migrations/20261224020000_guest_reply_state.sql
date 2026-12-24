create table nickwrite_private.guest_reply_reads(
 message_id uuid primary key references public.guest_messages(id) on delete cascade
);
revoke all on nickwrite_private.guest_reply_reads from public,anon,authenticated;

-- Only the current private conversation can be checked. Never return message content.
create function public.guest_reply_state(p_token text,p_seen uuid[] default '{}')
returns uuid[] language plpgsql security definer set search_path='' as $$
declare thread uuid; unread uuid[];
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' or cardinality(p_seen)>100 then return '{}'; end if;
 select t.id into thread from public.guest_threads t
 where t.token_hash=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8'))
 and t.expires_at>now() and not exists(select from public.guest_conversation_claims c where c.thread_id=t.id)
 for update;
 if thread is null then return '{}'; end if;
 perform nickwrite_guest.limit_access(thread);
 if cardinality(p_seen)>0 then
  insert into nickwrite_private.guest_reply_reads(message_id)
   select m.id from public.guest_messages m
   where m.thread_id=thread and m.sender='staff' and m.id=any(p_seen)
   on conflict do nothing;
 end if;
 -- Match the history window returned by guest_chat.
 select coalesce(array_agg(h.id order by h.created_at,h.id),'{}') into unread
 from (select id,sender,created_at from public.guest_messages where thread_id=thread
       order by created_at desc,id desc limit 100) h
 where h.sender='staff' and not exists(select from nickwrite_private.guest_reply_reads r where r.message_id=h.id);
 return unread;
end;$$;
revoke all on function public.guest_reply_state(text,uuid[]) from public;
grant execute on function public.guest_reply_state(text,uuid[]) to anon,authenticated;
