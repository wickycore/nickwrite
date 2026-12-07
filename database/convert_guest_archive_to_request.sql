alter table public.guest_conversation_claims add column request_id uuid unique references public.support_requests(id) on delete set null;
create function nickwrite_guest.convert_claim(p_thread uuid,p_service text,p_title text,p_description text,p_date date,p_confirm boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); linked uuid; new_id uuid;
begin
 if who is null or not exists(select 1 from auth.users u where u.id=who and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false) and u.deleted_at is null) then raise exception 'Confirmed account required'; end if;
 select c.request_id into linked from public.guest_conversation_claims c where c.thread_id=p_thread and c.user_id=who for update;
 if not found then raise exception 'Saved conversation unavailable'; end if;
 if linked is not null then
  if not exists(select 1 from public.support_requests r where r.id=linked and r.user_id=who) then raise exception 'Request unavailable'; end if;
  return linked;
 end if;
 if p_confirm is distinct from true or p_service is null or p_service not in ('research_guidance','tutoring','study_preparation','writing_editing','presentation_coaching','citation_formatting') or p_title is null or char_length(btrim(p_title)) not between 1 and 150 or p_description is null or char_length(btrim(p_description)) not between 1 and 5000 or (p_date is not null and p_date < current_date-1) then raise exception 'Invalid request details'; end if;
 insert into public.support_requests(user_id,service,title,description,preferred_date) values(who,p_service,btrim(p_title),btrim(p_description),p_date) returning id into new_id;
 update public.guest_conversation_claims set request_id=new_id where thread_id=p_thread and user_id=who;
 return new_id;
end; $$;
revoke all on function nickwrite_guest.convert_claim(uuid,text,text,text,date,boolean) from public,anon,authenticated;
grant execute on function nickwrite_guest.convert_claim(uuid,text,text,text,date,boolean) to authenticated;
create function public.convert_guest_claim(p_thread uuid,p_service text,p_title text,p_description text,p_date date,p_confirm boolean) returns uuid language sql security invoker set search_path='' as $$select nickwrite_guest.convert_claim(p_thread,p_service,p_title,p_description,p_date,p_confirm)$$;
revoke all on function public.convert_guest_claim(uuid,text,text,text,date,boolean) from public,anon,authenticated;
grant execute on function public.convert_guest_claim(uuid,text,text,text,date,boolean) to authenticated;
