-- Keep internal helpers away from signed in users where they are not needed in policies.
revoke execute on function private.notify(uuid, text, text, jsonb, text, public.member_role[], boolean, uuid, uuid[]) from authenticated;
revoke execute on function private.invoke_edge(text, jsonb) from authenticated;
revoke execute on function private.check_medicines() from authenticated;

-- Storage ---------------------------------------------------------------------
-- One private bucket. Paths are {circle_id}/{general|safety}/{file}.
-- Files are served only through short lived signed URLs.

insert into storage.buckets (id, name, public, file_size_limit)
values ('circle-media', 'circle-media', false, 52428800)
on conflict (id) do update set public = false;

create policy circle_media_select on storage.objects for select to authenticated
  using (
    bucket_id = 'circle-media'
    and private.is_circle_member(private.try_uuid((storage.foldername(name))[1]))
    and (
      (storage.foldername(name))[2] <> 'safety'
      or private.is_circle_member(private.try_uuid((storage.foldername(name))[1]), array['lead', 'family', 'carer']::public.member_role[])
    )
  );

create policy circle_media_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'circle-media'
    and (storage.foldername(name))[2] in ('general', 'safety')
    and private.is_circle_member(private.try_uuid((storage.foldername(name))[1]), array['lead', 'family', 'carer', 'friend']::public.member_role[])
    and (
      (storage.foldername(name))[2] <> 'safety'
      or private.is_circle_member(private.try_uuid((storage.foldername(name))[1]), array['lead', 'family', 'carer']::public.member_role[])
    )
  );

create policy circle_media_update on storage.objects for update to authenticated
  using (
    bucket_id = 'circle-media'
    and (owner_id = (select auth.uid())::text or private.can_manage(private.try_uuid((storage.foldername(name))[1])))
  );

create policy circle_media_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'circle-media'
    and (owner_id = (select auth.uid())::text or private.can_manage(private.try_uuid((storage.foldername(name))[1])))
  );

-- Scheduled jobs ----------------------------------------------------------------
-- pg_cron runs the medicine check and asks Edge Functions to send pushes and
-- the weekly update. Jobs are created only where pg_cron is available.

create extension if not exists pg_net with schema extensions;

do $outer$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;

    perform cron.unschedule(jobid) from cron.job where jobname like 'ndini_%';

    perform cron.schedule('ndini_check_medicines', '*/5 * * * *', $$ select private.check_medicines(); $$);
    perform cron.schedule('ndini_push_dispatch', '* * * * *', $$ select private.invoke_edge('push', '{}'::jsonb); $$);
    -- Sunday 16:00 UTC is 18:00 in Harare.
    perform cron.schedule('ndini_weekly_update', '0 16 * * 0', $$ select private.invoke_edge('weekly-update', '{}'::jsonb); $$);
    -- Keep the notification table small.
    perform cron.schedule('ndini_cleanup', '30 2 * * *', $$
      delete from public.notifications where created_at < now() - interval '90 days';
      delete from public.medication_dose_alerts where created_at < now() - interval '30 days';
    $$);
  end if;
end
$outer$;
