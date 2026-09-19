-- Ndini functions: circle setup, invites, safety, alerts, summaries, audit.

create or replace function private.default_modules()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['companion', 'memory_inbox', 'schedule', 'medicines', 'diary', 'doctor_summary',
               'weekly_update', 'wellbeing', 'guidance', 'safety', 'ai']::text[];
$$;

create or replace function private.new_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
$$;

create or replace function private.new_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  i integer;
begin
  loop
    candidate := '';
    for i in 1..6 loop
      candidate := candidate || substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.invites where code = candidate);
  end loop;
  return candidate;
end;
$$;

-- Notifications -------------------------------------------------------------
-- Rows hold a type and data only. The app and the push function turn them
-- into words from the single i18n file.

create or replace function private.notify(
  p_circle uuid,
  p_type text,
  p_pref text,
  p_data jsonb,
  p_url text,
  p_roles public.member_role[] default null,
  p_health_only boolean default false,
  p_exclude uuid default null,
  p_extra_users uuid[] default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  insert into public.notifications (circle_id, user_id, type, data, url)
  select distinct p_circle, m.user_id, p_type, coalesce(p_data, '{}'::jsonb), p_url
  from public.circle_members m
  left join public.notification_preferences np on np.user_id = m.user_id and np.circle_id = m.circle_id
  where m.circle_id = p_circle
    and (
      (p_roles is null or m.role = any (p_roles))
      or (p_extra_users is not null and m.user_id = any (p_extra_users))
    )
    and (not p_health_only or m.role in ('lead', 'family', 'clinician') or (m.role = 'carer' and m.health_access))
    and (p_exclude is null or m.user_id <> p_exclude)
    and coalesce((np.prefs ->> p_pref)::boolean, true);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Edge Function invocation from the database (pg_net). Does nothing until the
-- project URL and service key are stored in Vault (see the setup guide).
create or replace function private.invoke_edge(p_function text, p_body jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_key text;
begin
  begin
    select decrypted_secret into v_url from vault.decrypted_secrets where name = 'ndini_project_url';
    select decrypted_secret into v_key from vault.decrypted_secrets where name = 'ndini_service_role_key';
  exception when others then
    return;
  end;
  if v_url is null or v_key is null then
    return;
  end if;
  begin
    perform net.http_post(
      url := v_url || '/functions/v1/' || p_function,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_key),
      body := p_body
    );
  exception when others then
    raise warning 'invoke_edge % failed: %', p_function, sqlerrm;
  end;
end;
$$;

create or replace function public.admin_set_edge_config(p_url text, p_service_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from vault.secrets where name in ('ndini_project_url', 'ndini_service_role_key');
  perform vault.create_secret(p_url, 'ndini_project_url');
  perform vault.create_secret(p_service_key, 'ndini_service_role_key');
end;
$$;
revoke all on function public.admin_set_edge_config(text, text) from public, anon, authenticated;
grant execute on function public.admin_set_edge_config(text, text) to service_role;

-- Circle setup ----------------------------------------------------------------

create or replace function public.create_circle(
  p_setup_path text,
  p_person jsonb,
  p_member jsonb default '{}'::jsonb,
  p_consent jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_circle uuid;
  v_role public.member_role;
  v_can_manage boolean := false;
  v_full_name text := nullif(trim(p_person ->> 'full_name'), '');
  v_called text := nullif(trim(p_person ->> 'preferred_name'), '');
  v_module text;
begin
  if v_uid is null then
    raise exception 'Sign in first';
  end if;
  if v_full_name is null then
    raise exception 'A name is needed';
  end if;
  if p_setup_path not in ('self', 'family', 'carer', 'friend') then
    raise exception 'Unknown setup path';
  end if;
  if p_setup_path in ('family', 'carer') and p_consent is null then
    raise exception 'Consent details are needed';
  end if;

  v_role := case p_setup_path
    when 'self' then 'lead'
    when 'family' then 'lead'
    when 'carer' then 'carer'
    else 'friend'
  end::public.member_role;
  v_can_manage := p_setup_path in ('carer', 'friend');

  insert into public.users_profile (id) values (v_uid) on conflict (id) do nothing;

  insert into public.circles (name, setup_path, created_by, timezone)
  values (
    coalesce(nullif(trim(p_member ->> 'circle_name'), ''), coalesce(v_called, v_full_name) || '''s circle'),
    p_setup_path,
    v_uid,
    coalesce(nullif(p_member ->> 'timezone', ''), 'Africa/Harare')
  )
  returning id into v_circle;

  insert into public.circle_members (circle_id, user_id, role, can_manage, health_access, display_name, relationship, phone, whatsapp)
  values (
    v_circle, v_uid, v_role, v_can_manage, false,
    nullif(trim(p_member ->> 'display_name'), ''),
    case when p_setup_path = 'self' then 'self' else nullif(trim(p_member ->> 'relationship'), '') end,
    nullif(trim(p_member ->> 'phone'), ''),
    nullif(trim(p_member ->> 'whatsapp'), '')
  );

  insert into public.persons (circle_id, full_name, preferred_name, favourite_things, owner_user_id)
  values (
    v_circle, v_full_name, v_called,
    coalesce((select array_agg(value) from jsonb_array_elements_text(coalesce(p_person -> 'favourite_things', '[]'::jsonb)) where value <> ''), '{}'),
    case when p_setup_path = 'self' then v_uid else null end
  );

  insert into public.companion_settings (circle_id) values (v_circle);

  foreach v_module in array private.default_modules() loop
    insert into public.feature_flags (circle_id, module, enabled) values (v_circle, v_module, true);
  end loop;

  insert into public.emergency_cards (circle_id, token, first_name, active)
  values (v_circle, private.new_token(), split_part(coalesce(v_called, v_full_name), ' ', 1), false);

  insert into public.missing_packs (circle_id) values (v_circle);

  if p_consent is not null then
    insert into public.consents (circle_id, basis, given_by, given_by_name, relationship, method, details)
    values (
      v_circle,
      (p_consent ->> 'basis')::public.consent_basis,
      v_uid,
      coalesce(nullif(trim(p_consent ->> 'given_by_name'), ''), nullif(trim(p_member ->> 'display_name'), ''), v_full_name),
      nullif(trim(p_consent ->> 'relationship'), ''),
      coalesce(nullif(trim(p_consent ->> 'method'), ''), 'in app'),
      nullif(trim(p_consent ->> 'details'), '')
    );
  end if;

  -- The short self setup names one person to call.
  if p_person ? 'call_person' and nullif(trim(p_person -> 'call_person' ->> 'name'), '') is not null then
    insert into public.people (circle_id, name, relationship, relationship_phrase, phone, whatsapp, call_method, sort_order)
    values (
      v_circle,
      trim(p_person -> 'call_person' ->> 'name'),
      nullif(trim(p_person -> 'call_person' ->> 'relationship'), ''),
      nullif(trim(p_person -> 'call_person' ->> 'relationship_phrase'), ''),
      nullif(trim(p_person -> 'call_person' ->> 'phone'), ''),
      nullif(trim(p_person -> 'call_person' ->> 'phone'), ''),
      'phone',
      0
    );
  end if;

  return v_circle;
end;
$$;
revoke all on function public.create_circle(text, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.create_circle(text, jsonb, jsonb, jsonb) to authenticated;

-- Invites -------------------------------------------------------------------

create or replace function public.create_invite(
  p_circle uuid,
  p_role public.member_role,
  p_email text default null,
  p_phone text default null,
  p_note text default null
)
returns public.invites
language plpgsql
security definer
set search_path = ''
as $$
declare v_invite public.invites;
begin
  if not private.can_manage(p_circle) then
    raise exception 'Only a Lead can invite people';
  end if;
  insert into public.invites (circle_id, code, role, email, phone, note, invited_by)
  values (p_circle, private.new_invite_code(), p_role, nullif(trim(p_email), ''), nullif(trim(p_phone), ''), nullif(trim(p_note), ''), auth.uid())
  returning * into v_invite;
  return v_invite;
end;
$$;
revoke all on function public.create_invite(uuid, public.member_role, text, text, text) from public, anon;
grant execute on function public.create_invite(uuid, public.member_role, text, text, text) to authenticated;

create or replace function public.preview_invite(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare r record;
begin
  select i.role, i.expires_at, i.revoked_at, i.accepted_at, c.name as circle_name,
         coalesce(p.preferred_name, p.full_name) as person_name
  into r
  from public.invites i
  join public.circles c on c.id = i.circle_id
  left join public.persons p on p.circle_id = i.circle_id
  where i.code = upper(trim(p_code));
  if not found then
    return jsonb_build_object('valid', false, 'reason', 'not_found');
  end if;
  if r.revoked_at is not null or r.accepted_at is not null or r.expires_at < now() then
    return jsonb_build_object('valid', false, 'reason', 'expired');
  end if;
  return jsonb_build_object('valid', true, 'role', r.role, 'circle_name', r.circle_name, 'person_name', r.person_name);
end;
$$;
revoke all on function public.preview_invite(text) from public, anon;
grant execute on function public.preview_invite(text) to authenticated;

create or replace function public.accept_invite(
  p_code text,
  p_display_name text default null,
  p_relationship text default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.invites;
begin
  if v_uid is null then
    raise exception 'Sign in first';
  end if;
  select * into v_inv from public.invites
   where code = upper(trim(p_code))
     and revoked_at is null and accepted_at is null and expires_at > now()
   for update;
  if not found then
    raise exception 'This invite is not valid any more';
  end if;

  insert into public.users_profile (id) values (v_uid) on conflict (id) do nothing;

  perform set_config('ndini.trusted', 'on', true);
  insert into public.circle_members (circle_id, user_id, role, display_name, relationship, phone)
  values (v_inv.circle_id, v_uid, v_inv.role, nullif(trim(p_display_name), ''), nullif(trim(p_relationship), ''), nullif(trim(p_phone), ''))
  on conflict (circle_id, user_id) do update
    set role = case when excluded.role = 'lead' then excluded.role else public.circle_members.role end;
  perform set_config('ndini.trusted', 'off', true);

  update public.invites set accepted_by = v_uid, accepted_at = now() where id = v_inv.id;
  return v_inv.circle_id;
end;
$$;
revoke all on function public.accept_invite(text, text, text, text) from public, anon;
grant execute on function public.accept_invite(text, text, text, text) to authenticated;

-- Safety ----------------------------------------------------------------------

create or replace function public.get_emergency_card(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare r public.emergency_cards;
begin
  select * into r from public.emergency_cards where token = p_token and active;
  if not found then
    return null;
  end if;
  insert into public.audit_log (circle_id, actor_id, action, table_name, record_id, details)
  values (r.circle_id, auth.uid(), 'view', 'emergency_cards', r.id, jsonb_build_object('via', 'public_page'));
  return jsonb_build_object(
    'first_name', r.first_name,
    'critical_notes', r.critical_notes,
    'contacts', (
      select coalesce(jsonb_agg(jsonb_build_object('name', c ->> 'name', 'relationship', c ->> 'relationship', 'phone', c ->> 'phone')), '[]'::jsonb)
      from jsonb_array_elements(r.contacts) c
    )
  );
end;
$$;
revoke all on function public.get_emergency_card(text) from public;
grant execute on function public.get_emergency_card(text) to anon, authenticated;

create or replace function public.regenerate_emergency_token(p_circle uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare v_token text := private.new_token();
begin
  if not private.is_circle_member(p_circle, array['lead', 'family']::public.member_role[]) then
    raise exception 'Only a Lead or family member can do this';
  end if;
  update public.emergency_cards set token = v_token where circle_id = p_circle;
  return v_token;
end;
$$;
revoke all on function public.regenerate_emergency_token(uuid) from public, anon;
grant execute on function public.regenerate_emergency_token(uuid) to authenticated;

-- Who is on duty now: the current rota shift, otherwise a Lead.
create or replace function public.get_on_duty(p_circle uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare r record;
begin
  if not private.is_circle_member(p_circle) then
    raise exception 'Not a member of this circle';
  end if;
  select s.carer_name as name,
         coalesce(s.phone, m.phone) as phone,
         coalesce(m.whatsapp, s.phone, m.phone) as whatsapp,
         m.user_id
  into r
  from public.rota_shifts s
  left join public.circle_members m on m.id = s.member_id
  where s.circle_id = p_circle and now() between s.starts_at and s.ends_at
  order by s.starts_at desc
  limit 1;
  if found then
    return jsonb_build_object('source', 'rota', 'name', r.name, 'phone', r.phone, 'whatsapp', r.whatsapp, 'user_id', r.user_id);
  end if;
  select coalesce(m.display_name, u.display_name) as name, m.phone, m.whatsapp, m.user_id
  into r
  from public.circle_members m
  join public.users_profile u on u.id = m.user_id
  where m.circle_id = p_circle and m.role = 'lead'
  order by (m.phone is null), m.created_at
  limit 1;
  if found then
    return jsonb_build_object('source', 'lead', 'name', r.name, 'phone', r.phone, 'whatsapp', r.whatsapp, 'user_id', r.user_id);
  end if;
  return jsonb_build_object('source', 'none');
end;
$$;
revoke all on function public.get_on_duty(uuid) from public, anon;
grant execute on function public.get_on_duty(uuid) to authenticated;

-- Distress and help alerts go to the carer on duty and to every Lead.
create or replace function public.raise_alert(p_circle uuid, p_kind text, p_note text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_duty jsonb;
  v_duty_user uuid;
begin
  if p_kind not in ('distress', 'help') then
    raise exception 'Unknown alert';
  end if;
  if auth.uid() is not null and not private.is_circle_member(p_circle) then
    raise exception 'Not a member of this circle';
  end if;
  select (s.member_user) into v_duty_user
  from (
    select m.user_id as member_user
    from public.rota_shifts s
    join public.circle_members m on m.id = s.member_id
    where s.circle_id = p_circle and now() between s.starts_at and s.ends_at
    limit 1
  ) s;
  v_duty := jsonb_build_object('note', left(coalesce(p_note, ''), 280));
  return private.notify(
    p_circle, p_kind, 'distress', v_duty, '/c/' || p_circle || '/dashboard',
    array['lead']::public.member_role[], false, null,
    case when v_duty_user is null then null else array[v_duty_user] end
  );
end;
$$;
revoke all on function public.raise_alert(uuid, text, text) from public, anon;
grant execute on function public.raise_alert(uuid, text, text) to authenticated, service_role;

-- Memory approval ------------------------------------------------------------

create or replace function public.approve_memory(
  p_memory uuid,
  p_caption text default null,
  p_chapter uuid default null,
  p_person uuid default null,
  p_playlist uuid default null,
  p_use_in_remember boolean default null,
  p_prompt_question text default null
)
returns public.memories
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_mem public.memories;
  v_media public.media;
begin
  select * into v_mem from public.memories where id = p_memory;
  if not found or not private.can_manage(v_mem.circle_id) then
    raise exception 'Only a Lead can approve memories';
  end if;

  update public.memories set
    status = 'approved',
    caption = coalesce(p_caption, caption),
    chapter_id = coalesce(p_chapter, chapter_id),
    person_ref_id = coalesce(p_person, person_ref_id),
    playlist_id = coalesce(p_playlist, playlist_id),
    use_in_remember = coalesce(p_use_in_remember, use_in_remember),
    prompt_question = coalesce(p_prompt_question, prompt_question),
    approved_by = auth.uid(),
    approved_at = now()
  where id = p_memory
  returning * into v_mem;

  -- Songs and audio assigned to a playlist become tracks.
  if v_mem.playlist_id is not null and v_mem.media_id is not null then
    select * into v_media from public.media where id = v_mem.media_id;
    if v_media.kind = 'audio' and not exists (
      select 1 from public.tracks where playlist_id = v_mem.playlist_id and media_id = v_mem.media_id
    ) then
      insert into public.tracks (circle_id, playlist_id, title, media_id, sort_order)
      values (v_mem.circle_id, v_mem.playlist_id, coalesce(v_mem.title, v_mem.caption, 'Song'), v_mem.media_id,
              (select coalesce(max(sort_order), 0) + 1 from public.tracks where playlist_id = v_mem.playlist_id));
    end if;
  end if;

  return v_mem;
end;
$$;
grant execute on function public.approve_memory(uuid, text, uuid, uuid, uuid, boolean, text) to authenticated;

-- Guidance search (full text) --------------------------------------------------

create or replace function public.search_guidance(p_query text, p_circle uuid default null, p_limit integer default 3)
returns table (id uuid, slug text, title text, category text, summary text, body text, rank real)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select websearch_to_tsquery('english', array_to_string(
      array(select w from regexp_split_to_table(lower(coalesce(p_query, '')), '[^a-z0-9]+') w where length(w) > 2),
      ' or '
    )) as query
  )
  select a.id, a.slug, a.title, a.category, a.summary, a.body, ts_rank(a.fts, q.query) as rank
  from public.guidance_articles a, q
  where a.published
    and (a.circle_id is null or a.circle_id = p_circle)
    and a.fts @@ q.query
  order by rank desc
  limit greatest(1, least(p_limit, 10));
$$;
grant execute on function public.search_guidance(text, uuid, integer) to authenticated, service_role;

-- Summary numbers for the doctor PDF and the weekly update --------------------

create or replace function public.circle_summary(p_circle uuid, p_from date, p_to date)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'from', p_from,
    'to', p_to,
    'diary', coalesce((
      select jsonb_object_agg(kind, jsonb_build_object('entries', n, 'average', avg_score))
      from (
        select kind, count(*) as n, round(avg(score)::numeric, 1) as avg_score
        from public.diary_entries
        where circle_id = p_circle and entry_date between p_from and p_to
        group by kind
      ) d
    ), '{}'::jsonb),
    'incidents', (
      select count(*) from public.diary_entries
      where circle_id = p_circle and kind = 'incident' and entry_date between p_from and p_to
    ),
    'behaviour', jsonb_build_object(
      'count', (select count(*) from public.behaviour_logs where circle_id = p_circle and occurred_at::date between p_from and p_to),
      'top_triggers', coalesce((
        select jsonb_agg(jsonb_build_object('trigger', t, 'count', n))
        from (
          select t, count(*) as n
          from public.behaviour_logs b, unnest(b.triggers) t
          where b.circle_id = p_circle and b.occurred_at::date between p_from and p_to
          group by t order by n desc limit 5
        ) x
      ), '[]'::jsonb)
    ),
    'medicines', jsonb_build_object(
      'given', (select count(*) from public.medication_logs where circle_id = p_circle and status = 'given' and scheduled_for::date between p_from and p_to),
      'missed', (select count(*) from public.medication_logs where circle_id = p_circle and status = 'missed' and scheduled_for::date between p_from and p_to),
      'refused', (select count(*) from public.medication_logs where circle_id = p_circle and status = 'refused' and scheduled_for::date between p_from and p_to)
    ),
    'visits', (select count(*) from public.schedule_events where circle_id = p_circle and kind = 'visit' and starts_at::date between p_from and p_to)
  );
$$;
grant execute on function public.circle_summary(uuid, date, date) to authenticated, service_role;

-- Audit ---------------------------------------------------------------------------

create or replace function public.log_view(p_circle uuid, p_table text, p_record uuid default null, p_details jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_circle_member(p_circle) then
    return;
  end if;
  insert into public.audit_log (circle_id, actor_id, action, table_name, record_id, details)
  values (p_circle, auth.uid(), 'view', left(p_table, 64), p_record, coalesce(p_details, '{}'::jsonb));
end;
$$;
revoke all on function public.log_view(uuid, text, uuid, jsonb) from public, anon;
grant execute on function public.log_view(uuid, text, uuid, jsonb) to authenticated;

create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb;
  v_changed jsonb := '[]'::jsonb;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_agg(e.key), '[]'::jsonb) into v_changed
    from jsonb_each(to_jsonb(new)) e
    where e.key not in ('updated_at') and e.value is distinct from (to_jsonb(old) -> e.key);
  end if;
  -- Skip rows whose circle is being deleted.
  if not exists (select 1 from public.circles where id = (v_row ->> 'circle_id')::uuid) then
    return null;
  end if;
  insert into public.audit_log (circle_id, actor_id, action, table_name, record_id, details)
  values (
    (v_row ->> 'circle_id')::uuid,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    (v_row ->> 'id')::uuid,
    case when tg_op = 'UPDATE' then jsonb_build_object('changed', v_changed) else '{}'::jsonb end
  );
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['person_health', 'medications', 'medication_logs', 'emergency_cards', 'missing_packs',
    'diary_entries', 'behaviour_logs', 'consents', 'circle_members', 'feature_flags', 'invites']
  loop
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$s for each row execute function private.audit_row()', t);
  end loop;
end $$;

-- Notification triggers ---------------------------------------------------------

create or replace function private.on_memory_pending()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    perform private.notify(
      new.circle_id, 'approval_needed', 'approvals',
      jsonb_build_object('kind', new.kind, 'title', coalesce(new.title, '')),
      '/c/' || new.circle_id || '/inbox',
      array['lead']::public.member_role[], false, new.submitted_by
    );
  end if;
  return null;
end;
$$;
create trigger notify_memory_pending after insert or update of status on public.memories
  for each row execute function private.on_memory_pending();

create or replace function private.on_medication_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_name text;
begin
  if new.status in ('missed', 'refused') then
    select name into v_name from public.medications where id = new.medication_id;
    perform private.notify(
      new.circle_id, 'medicine_missed', 'medicines',
      jsonb_build_object('medicine', v_name, 'status', new.status, 'scheduled_for', new.scheduled_for),
      '/c/' || new.circle_id || '/medicines',
      array['lead', 'family', 'carer']::public.member_role[], true, new.logged_by
    );
  end if;
  return null;
end;
$$;
create trigger notify_medication_log after insert on public.medication_logs
  for each row execute function private.on_medication_log();

create or replace function private.on_rota_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_row public.rota_shifts;
begin
  v_row := case when tg_op = 'DELETE' then old else new end;
  if not exists (select 1 from public.circles where id = v_row.circle_id) then
    return null;
  end if;
  perform private.notify(
    v_row.circle_id, 'rota_changed', 'rota',
    jsonb_build_object('carer', v_row.carer_name, 'starts_at', v_row.starts_at, 'change', lower(tg_op)),
    '/c/' || v_row.circle_id || '/schedule',
    array['lead', 'family', 'carer']::public.member_role[], false, auth.uid()
  );
  return null;
end;
$$;
create trigger notify_rota_change after insert or update or delete on public.rota_shifts
  for each row execute function private.on_rota_change();

-- Push delivery: ask the push function to send new notifications straight away.
create or replace function private.on_notification_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.invoke_edge('push', '{}'::jsonb);
  return null;
end;
$$;
create trigger push_on_notification after insert on public.notifications
  for each statement execute function private.on_notification_created();

-- Scheduled checks ----------------------------------------------------------------

-- Doses that are more than an hour late with nothing logged raise one alert.
create or replace function private.check_medicines()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  t time;
  v_dose timestamptz;
  v_count integer := 0;
begin
  for r in
    select m.id, m.circle_id, m.name, m.times, c.timezone
    from public.medications m
    join public.circles c on c.id = m.circle_id
    where m.active
      and (m.start_date is null or m.start_date <= (now() at time zone c.timezone)::date)
      and (m.end_date is null or m.end_date >= (now() at time zone c.timezone)::date)
  loop
    foreach t in array r.times loop
      v_dose := (((now() at time zone r.timezone)::date + t)::timestamp) at time zone r.timezone;
      if v_dose < now() - interval '60 minutes'
         and v_dose > now() - interval '6 hours'
         and not exists (
           select 1 from public.medication_logs l
           where l.medication_id = r.id
             and l.scheduled_for between v_dose - interval '90 minutes' and v_dose + interval '90 minutes'
         )
         and not exists (
           select 1 from public.medication_dose_alerts a where a.medication_id = r.id and a.scheduled_for = v_dose
         )
      then
        insert into public.medication_dose_alerts (circle_id, medication_id, scheduled_for) values (r.circle_id, r.id, v_dose);
        perform private.notify(
          r.circle_id, 'medicine_not_logged', 'medicines',
          jsonb_build_object('medicine', r.name, 'scheduled_for', v_dose),
          '/c/' || r.circle_id || '/medicines',
          array['lead', 'family', 'carer']::public.member_role[], true
        );
        v_count := v_count + 1;
      end if;
    end loop;
  end loop;
  return v_count;
end;
$$;

-- Delete a whole circle -------------------------------------------------------------

create or replace function public.delete_circle(p_circle uuid, p_confirm text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_name text;
begin
  if not private.is_circle_member(p_circle, array['lead']::public.member_role[]) then
    raise exception 'Only a Lead can delete a circle';
  end if;
  select name into v_name from public.circles where id = p_circle;
  if v_name is distinct from p_confirm then
    raise exception 'The name you typed does not match';
  end if;
  delete from public.circles where id = p_circle;
end;
$$;
revoke all on function public.delete_circle(uuid, text) from public, anon;
grant execute on function public.delete_circle(uuid, text) to authenticated;

-- Private helpers are never callable by anonymous visitors.
revoke all on all functions in schema private from anon, public;
grant execute on all functions in schema private to authenticated, service_role;
