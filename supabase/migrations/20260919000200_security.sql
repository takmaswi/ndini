-- Ndini security: helper functions and Row Level Security on every table.
--
-- Access summary
--   lead       full control of the circle
--   family     content, diary, schedule, medicines
--   carer      daily logging; health data only after a Lead approves (health_access)
--   friend     memories and messages only; never health, medicines, diary or emergency details
--   clinician  read only summaries (health, diary, medicines)

-- Helpers -----------------------------------------------------------------

create or replace function private.is_circle_member(p_circle uuid, p_roles public.member_role[] default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = p_circle
      and m.user_id = (select auth.uid())
      and (p_roles is null or m.role = any (p_roles))
  );
$$;

create or replace function private.can_manage(p_circle uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = p_circle
      and m.user_id = (select auth.uid())
      and (m.role = 'lead' or (m.can_manage and m.role <> 'clinician'))
  );
$$;

create or replace function private.can_see_health(p_circle uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = p_circle
      and m.user_id = (select auth.uid())
      and (m.role in ('lead', 'family', 'clinician') or (m.role = 'carer' and m.health_access))
  );
$$;

-- Who may record health events (medicines given, health profile edits).
create or replace function private.can_write_health(p_circle uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = p_circle
      and m.user_id = (select auth.uid())
      and (m.role in ('lead', 'family') or (m.role = 'carer' and m.health_access))
  );
$$;

create or replace function private.shares_circle(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.circle_members a
    join public.circle_members b on a.circle_id = b.circle_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user
  );
$$;

create or replace function private.try_uuid(p text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;

grant execute on all functions in schema private to authenticated, service_role;

-- Public wrapper with the name used across the codebase and tests.
create or replace function public.is_circle_member(circle_id uuid, roles public.member_role[] default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_circle_member(circle_id, roles);
$$;

-- Enable RLS everywhere ---------------------------------------------------

do $$
declare t text;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Anonymous visitors never touch tables directly. The public emergency page
-- uses a security definer function instead.
revoke all on all tables in schema public from anon;

-- users_profile -----------------------------------------------------------

create policy users_profile_select on public.users_profile for select to authenticated
  using (id = (select auth.uid()) or private.shares_circle(id));
create policy users_profile_update on public.users_profile for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- circles -----------------------------------------------------------------

create policy circles_select on public.circles for select to authenticated
  using (private.is_circle_member(id));
create policy circles_update on public.circles for update to authenticated
  using (private.can_manage(id)) with check (private.can_manage(id));
create policy circles_delete on public.circles for delete to authenticated
  using (private.is_circle_member(id, array['lead']::public.member_role[]));

-- circle_members ----------------------------------------------------------

create policy circle_members_select on public.circle_members for select to authenticated
  using (private.is_circle_member(circle_id));
create policy circle_members_update_lead on public.circle_members for update to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['lead']::public.member_role[]));
create policy circle_members_delete on public.circle_members for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_circle_member(circle_id, array['lead']::public.member_role[]));

-- Members may edit their own contact details but not their role or access.
create or replace function private.guard_member_self_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Service tasks and invite acceptance run without a signed in user.
  if (select auth.uid()) is null or current_setting('ndini.trusted', true) = 'on' then
    return new;
  end if;
  if private.is_circle_member(new.circle_id, array['lead']::public.member_role[]) then
    return new;
  end if;
  if new.role is distinct from old.role
     or new.health_access is distinct from old.health_access
     or new.can_manage is distinct from old.can_manage
     or new.user_id is distinct from old.user_id
     or new.circle_id is distinct from old.circle_id then
    raise exception 'Only a Lead can change roles or access';
  end if;
  return new;
end;
$$;
create trigger guard_member_self_update before update on public.circle_members
  for each row execute function private.guard_member_self_update();

create policy circle_members_update_self on public.circle_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Keep at least one Lead once a circle has one.
create or replace function private.guard_last_lead()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare remaining integer;
begin
  if old.role <> 'lead' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role = 'lead' then
    return new;
  end if;
  -- Allow cascades when the whole circle is being deleted.
  if not exists (select 1 from public.circles c where c.id = old.circle_id) then
    return coalesce(new, old);
  end if;
  select count(*) into remaining from public.circle_members
    where circle_id = old.circle_id and role = 'lead' and id <> old.id;
  if remaining = 0 then
    raise exception 'A circle needs at least one Lead';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger guard_last_lead before update or delete on public.circle_members
  for each row execute function private.guard_last_lead();

-- invites -----------------------------------------------------------------

create policy invites_select on public.invites for select to authenticated
  using (private.can_manage(circle_id));
create policy invites_update on public.invites for update to authenticated
  using (private.can_manage(circle_id)) with check (private.can_manage(circle_id));
create policy invites_delete on public.invites for delete to authenticated
  using (private.can_manage(circle_id));

-- persons -----------------------------------------------------------------

create policy persons_select on public.persons for select to authenticated
  using (private.is_circle_member(circle_id));
create policy persons_update on public.persons for update to authenticated
  using (private.can_manage(circle_id) or owner_user_id = (select auth.uid()))
  with check (private.can_manage(circle_id) or owner_user_id = (select auth.uid()));

-- person_health -----------------------------------------------------------

create policy person_health_select on public.person_health for select to authenticated
  using (private.can_see_health(circle_id));
create policy person_health_insert on public.person_health for insert to authenticated
  with check (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));
create policy person_health_update on public.person_health for update to authenticated
  using (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));
create policy person_health_delete on public.person_health for delete to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]));

-- consents ----------------------------------------------------------------

create policy consents_select on public.consents for select to authenticated
  using (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]) or given_by = (select auth.uid()));
create policy consents_insert on public.consents for insert to authenticated
  with check (private.can_manage(circle_id));
create policy consents_delete on public.consents for delete to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]));

-- media -------------------------------------------------------------------

create policy media_select on public.media for select to authenticated
  using (
    private.is_circle_member(circle_id)
    and (not is_sensitive or private.is_circle_member(circle_id, array['lead', 'family', 'carer']::public.member_role[]))
  );
create policy media_insert on public.media for insert to authenticated
  with check (
    private.is_circle_member(circle_id, array['lead', 'family', 'carer', 'friend']::public.member_role[])
    and uploaded_by = (select auth.uid())
    and (not is_sensitive or private.is_circle_member(circle_id, array['lead', 'family', 'carer']::public.member_role[]))
  );
create policy media_update on public.media for update to authenticated
  using (private.can_manage(circle_id) or uploaded_by = (select auth.uid()))
  with check (private.can_manage(circle_id) or uploaded_by = (select auth.uid()));
create policy media_delete on public.media for delete to authenticated
  using (private.can_manage(circle_id) or uploaded_by = (select auth.uid()));

-- Content managed by Leads (and circle managers) --------------------------

do $$
declare t text;
begin
  foreach t in array array['people', 'life_chapters', 'playlists', 'tracks', 'activity_items']
  loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (private.is_circle_member(circle_id))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (private.can_manage(circle_id))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (private.can_manage(circle_id)) with check (private.can_manage(circle_id))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (private.can_manage(circle_id))', t);
  end loop;
end $$;

-- Family may also add people and chapters while building the profile.
create policy people_insert_family on public.people for insert to authenticated
  with check (private.is_circle_member(circle_id, array['family']::public.member_role[]));
create policy people_update_family on public.people for update to authenticated
  using (private.is_circle_member(circle_id, array['family']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['family']::public.member_role[]));
create policy life_chapters_insert_family on public.life_chapters for insert to authenticated
  with check (private.is_circle_member(circle_id, array['family']::public.member_role[]));
create policy life_chapters_update_family on public.life_chapters for update to authenticated
  using (private.is_circle_member(circle_id, array['family']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['family']::public.member_role[]));

-- memories ----------------------------------------------------------------

create policy memories_select on public.memories for select to authenticated
  using (
    private.can_manage(circle_id)
    or submitted_by = (select auth.uid())
    or (status = 'approved' and private.is_circle_member(circle_id))
  );
create policy memories_insert on public.memories for insert to authenticated
  with check (
    private.is_circle_member(circle_id, array['lead', 'family', 'carer', 'friend']::public.member_role[])
    and submitted_by = (select auth.uid())
    and (status in ('draft', 'pending') or private.can_manage(circle_id))
  );
create policy memories_update on public.memories for update to authenticated
  using (private.can_manage(circle_id) or (submitted_by = (select auth.uid()) and status in ('draft', 'pending')))
  with check (private.can_manage(circle_id) or (submitted_by = (select auth.uid()) and status in ('draft', 'pending')));
create policy memories_delete on public.memories for delete to authenticated
  using (private.can_manage(circle_id) or (submitted_by = (select auth.uid()) and status in ('draft', 'pending')));

-- Care records visible to the care team (not friends) ---------------------

do $$
declare t text;
begin
  foreach t in array array['reminders', 'schedule_events', 'rota_shifts']
  loop
    execute format($f$create policy %1$s_select on public.%1$s for select to authenticated
      using (private.is_circle_member(circle_id, array['lead','family','carer','clinician']::public.member_role[]))$f$, t);
    execute format($f$create policy %1$s_insert on public.%1$s for insert to authenticated
      with check (private.is_circle_member(circle_id, array['lead','family','carer']::public.member_role[]))$f$, t);
    execute format($f$create policy %1$s_update on public.%1$s for update to authenticated
      using (private.is_circle_member(circle_id, array['lead','family','carer']::public.member_role[]))
      with check (private.is_circle_member(circle_id, array['lead','family','carer']::public.member_role[]))$f$, t);
    execute format($f$create policy %1$s_delete on public.%1$s for delete to authenticated
      using (private.is_circle_member(circle_id, array['lead','family']::public.member_role[]) or private.can_manage(circle_id))$f$, t);
  end loop;
end $$;

do $$
declare t text;
begin
  foreach t in array array['diary_entries', 'behaviour_logs']
  loop
    execute format($f$create policy %1$s_select on public.%1$s for select to authenticated
      using (private.is_circle_member(circle_id, array['lead','family','carer','clinician']::public.member_role[]))$f$, t);
    execute format($f$create policy %1$s_insert on public.%1$s for insert to authenticated
      with check (private.is_circle_member(circle_id, array['lead','family','carer']::public.member_role[]) and logged_by = (select auth.uid()))$f$, t);
    execute format($f$create policy %1$s_update on public.%1$s for update to authenticated
      using (logged_by = (select auth.uid()) or private.is_circle_member(circle_id, array['lead']::public.member_role[]))
      with check (private.is_circle_member(circle_id, array['lead','family','carer']::public.member_role[]))$f$, t);
    execute format($f$create policy %1$s_delete on public.%1$s for delete to authenticated
      using (logged_by = (select auth.uid()) or private.is_circle_member(circle_id, array['lead']::public.member_role[]))$f$, t);
  end loop;
end $$;

-- Medicines (health) --------------------------------------------------------

create policy medications_select on public.medications for select to authenticated
  using (private.can_see_health(circle_id));
create policy medications_insert on public.medications for insert to authenticated
  with check (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));
create policy medications_update on public.medications for update to authenticated
  using (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));
create policy medications_delete on public.medications for delete to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]));

create policy medication_logs_select on public.medication_logs for select to authenticated
  using (private.can_see_health(circle_id));
create policy medication_logs_insert on public.medication_logs for insert to authenticated
  with check (private.can_write_health(circle_id) and logged_by = (select auth.uid()));
create policy medication_logs_update on public.medication_logs for update to authenticated
  using (logged_by = (select auth.uid()) or private.is_circle_member(circle_id, array['lead']::public.member_role[]))
  with check (private.can_write_health(circle_id));
create policy medication_logs_delete on public.medication_logs for delete to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]));

create policy medication_dose_alerts_select on public.medication_dose_alerts for select to authenticated
  using (private.can_see_health(circle_id));

-- Wellbeing: private to the person who filled it in unless shared ----------

create policy wellbeing_select on public.wellbeing_checkins for select to authenticated
  using (
    user_id = (select auth.uid())
    or (shared and private.is_circle_member(circle_id, array['lead']::public.member_role[]))
  );
create policy wellbeing_insert on public.wellbeing_checkins for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy wellbeing_update on public.wellbeing_checkins for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy wellbeing_delete on public.wellbeing_checkins for delete to authenticated
  using (user_id = (select auth.uid()));

-- Guidance and directory: global rows readable by everyone signed in ------

create policy guidance_select on public.guidance_articles for select to authenticated
  using (published and (circle_id is null or private.is_circle_member(circle_id)));
create policy guidance_insert on public.guidance_articles for insert to authenticated
  with check (circle_id is not null and private.can_manage(circle_id));
create policy guidance_update on public.guidance_articles for update to authenticated
  using (circle_id is not null and private.can_manage(circle_id))
  with check (circle_id is not null and private.can_manage(circle_id));
create policy guidance_delete on public.guidance_articles for delete to authenticated
  using (circle_id is not null and private.can_manage(circle_id));

create policy directory_select on public.directory_contacts for select to authenticated
  using (circle_id is null or private.is_circle_member(circle_id));
create policy directory_insert on public.directory_contacts for insert to authenticated
  with check (circle_id is not null and private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));
create policy directory_update on public.directory_contacts for update to authenticated
  using (circle_id is not null and private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]))
  with check (circle_id is not null and private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));
create policy directory_delete on public.directory_contacts for delete to authenticated
  using (circle_id is not null and private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));

-- Safety --------------------------------------------------------------------

create policy emergency_cards_select on public.emergency_cards for select to authenticated
  using (private.can_see_health(circle_id));
create policy emergency_cards_update on public.emergency_cards for update to authenticated
  using (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['lead', 'family']::public.member_role[]));

-- The missing person pack must be usable by whoever is caring on the day.
create policy missing_packs_select on public.missing_packs for select to authenticated
  using (private.is_circle_member(circle_id, array['lead', 'family', 'carer']::public.member_role[]));
create policy missing_packs_insert on public.missing_packs for insert to authenticated
  with check (private.is_circle_member(circle_id, array['lead', 'family', 'carer']::public.member_role[]));
create policy missing_packs_update on public.missing_packs for update to authenticated
  using (private.is_circle_member(circle_id, array['lead', 'family', 'carer']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['lead', 'family', 'carer']::public.member_role[]));

-- Settings ------------------------------------------------------------------

create policy feature_flags_select on public.feature_flags for select to authenticated
  using (private.is_circle_member(circle_id));
create policy feature_flags_update on public.feature_flags for update to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['lead']::public.member_role[]));
create policy feature_flags_insert on public.feature_flags for insert to authenticated
  with check (private.is_circle_member(circle_id, array['lead']::public.member_role[]));

create policy companion_settings_select on public.companion_settings for select to authenticated
  using (private.is_circle_member(circle_id));
create policy companion_settings_update on public.companion_settings for update to authenticated
  using (private.can_manage(circle_id)) with check (private.can_manage(circle_id));

-- AI: transcripts visible to Leads and to whoever started them -------------

create policy ai_conversations_select on public.ai_conversations for select to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]) or started_by = (select auth.uid()));
create policy ai_messages_select on public.ai_messages for select to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]) or created_by = (select auth.uid()));
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]));

-- Notifications -------------------------------------------------------------

create policy push_subscriptions_all on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notification_preferences_all on public.notification_preferences for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

create policy weekly_updates_select on public.weekly_updates for select to authenticated
  using (private.can_see_health(circle_id));

-- Audit log: Leads read, nobody edits --------------------------------------

create policy audit_log_select on public.audit_log for select to authenticated
  using (private.is_circle_member(circle_id, array['lead']::public.member_role[]));
