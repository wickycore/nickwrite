-- Explicit, bounded removal. No scheduled deletion; staff must approve each batch.
create function nickwrite_guest.retention_preview() returns jsonb language plpgsql security definer set search_path='' as $$
declare eligible bigint; archived bigint;
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members a where a.user_id=auth.uid()) then raise exception 'Staff required';end if;
 select count(*) into eligible from public.guest_threads t where t.expires_at < now()-interval '30 days' and not exists(select 1 from public.guest_conversation_claims c where c.thread_id=t.id);
 select count(*) into archived from public.guest_conversation_claims;
 return jsonb_build_object('eligible',eligible,'protected_archives',archived,'days_after_expiry',30,'batch_limit',50);
end; $$;
create function public.guest_retention_preview() returns jsonb language sql security invoker set search_path='' as $$select nickwrite_guest.retention_preview()$$;
revoke all on function nickwrite_guest.retention_preview(),public.guest_retention_preview() from public,anon,authenticated;
grant execute on function nickwrite_guest.retention_preview(),public.guest_retention_preview() to authenticated;
create function nickwrite_guest.retention_cleanup(p_confirm boolean) returns integer language plpgsql security definer set search_path='' as $$
declare removed integer;
begin
 if auth.uid() is null or not exists(select 1 from public.admin_members a where a.user_id=auth.uid()) or p_confirm is distinct from true then raise exception 'Staff confirmation required';end if;
 with candidates as (
 select t.id from public.guest_threads t where t.expires_at < now()-interval '30 days' and not exists(select 1 from public.guest_conversation_claims c where c.thread_id=t.id) order by t.expires_at,t.id limit 50 for update of t skip locked
 ) delete from public.guest_threads t using candidates c where t.id=c.id and not exists(select 1 from public.guest_conversation_claims a where a.thread_id=t.id);
 get diagnostics removed=row_count;
 return removed;
end; $$;
create function public.guest_retention_cleanup(p_confirm boolean) returns integer language sql security invoker set search_path='' as $$select nickwrite_guest.retention_cleanup(p_confirm)$$;
revoke all on function nickwrite_guest.retention_cleanup(boolean),public.guest_retention_cleanup(boolean) from public,anon,authenticated;
grant execute on function nickwrite_guest.retention_cleanup(boolean),public.guest_retention_cleanup(boolean) to authenticated;
