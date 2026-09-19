-- RLS: one circle can never read another circle's data, and each role sees only what it should.
begin;
create extension if not exists pgtap with schema extensions;

select plan(104);

-- Helpers ------------------------------------------------------------------
create schema tests;
grant usage on schema tests to authenticated, anon;

create function tests.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create function tests.n(tbl text) returns bigint language plpgsql as $$
declare c bigint;
begin
  execute format('select count(*) from public.%I', tbl) into c;
  return c;
end $$;

create function tests.n_in(tbl text, circle uuid) returns bigint language plpgsql as $$
declare c bigint;
begin
  execute format('select count(*) from public.%I where circle_id = $1', tbl) into c using circle;
  return c;
end $$;

grant execute on all functions in schema tests to authenticated, anon;

-- Fixture ------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lead.a@test.local', '{"display_name":"Lead A"}', now(), now()),
  ('11111111-1111-1111-1111-111111111112', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'family.a@test.local', '{}', now(), now()),
  ('11111111-1111-1111-1111-111111111113', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carer.a@test.local', '{}', now(), now()),
  ('11111111-1111-1111-1111-111111111114', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carerh.a@test.local', '{}', now(), now()),
  ('11111111-1111-1111-1111-111111111115', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'friend.a@test.local', '{}', now(), now()),
  ('11111111-1111-1111-1111-111111111116', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'clinician.a@test.local', '{}', now(), now()),
  ('22222222-2222-2222-2222-222222222221', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lead.b@test.local', '{}', now(), now()),
  ('33333333-3333-3333-3333-333333333331', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'new@test.local', '{}', now(), now());

insert into public.circles (id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Circle A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Circle B');

insert into public.circle_members (circle_id, user_id, role, health_access, phone) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'lead', false, '+263770000111'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111112', 'family', false, null),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111113', 'carer', false, null),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111114', 'carer', true, '+263770000114'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111115', 'friend', false, null),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111116', 'clinician', false, null),
  ('bbbbbbbb-0000-0000-0000-00000000000b', '22222222-2222-2222-2222-222222222221', 'lead', false, null);

insert into public.persons (circle_id, full_name, preferred_name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Person A', 'Baba A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Person B', 'Mai B');
insert into public.person_health (circle_id, diagnosis) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Diagnosis A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Diagnosis B');
insert into public.consents (circle_id, basis, given_by_name, method) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'family_on_behalf', 'Lead A', 'in person'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'self', 'Person B', 'in app');
insert into public.people (circle_id, name, relationship_phrase) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Tendai', 'your son'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Rudo', 'your daughter');
insert into public.life_chapters (circle_id, kind, title) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'childhood', 'Growing up'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'work', 'Work');
insert into public.medications (id, circle_id, name, dose, times) values
  ('aaaaaaaa-1111-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Medicine A', '1 tablet', '{08:00}'),
  ('bbbbbbbb-1111-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Medicine B', '1 tablet', '{08:00}');
insert into public.medication_logs (circle_id, medication_id, scheduled_for, status) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-1111-0000-0000-000000000001', now() - interval '1 day', 'given'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'bbbbbbbb-1111-0000-0000-000000000001', now() - interval '1 day', 'given');
insert into public.diary_entries (circle_id, kind, score, note) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'mood', 4, 'Good day'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'sleep', 2, 'Poor night');
insert into public.behaviour_logs (circle_id, before_text, behaviour_text, triggers) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Visitors', 'Upset', '{noise}'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Evening', 'Restless', '{evening}');
insert into public.memories (id, circle_id, kind, status, title, submitted_by) values
  ('aaaaaaaa-2222-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'written', 'approved', 'Approved A', '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-2222-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'written', 'pending', 'Pending A', '11111111-1111-1111-1111-111111111112'),
  ('bbbbbbbb-2222-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'written', 'approved', 'Approved B', '22222222-2222-2222-2222-222222222221');
insert into public.media (circle_id, storage_path, kind, is_sensitive) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-00000000000a/general/a.png', 'image', false),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-00000000000a/safety/a.png', 'image', true),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-00000000000b/general/b.png', 'image', false);
insert into public.playlists (circle_id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Hymns'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Jazz');
insert into public.reminders (circle_id, kind, title, times) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'water', 'Water', '{10:00}'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'water', 'Water', '{10:00}');
insert into public.schedule_events (circle_id, title, starts_at) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Visit A', now() + interval '1 day'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Visit B', now() + interval '1 day');
insert into public.rota_shifts (circle_id, member_id, carer_name, starts_at, ends_at)
  select 'aaaaaaaa-0000-0000-0000-00000000000a', m.id, 'Carer H', now() - interval '1 hour', now() + interval '3 hours'
  from public.circle_members m where m.user_id = '11111111-1111-1111-1111-111111111114';
insert into public.rota_shifts (circle_id, carer_name, starts_at, ends_at) values
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Carer B', now(), now() + interval '2 hours');
insert into public.emergency_cards (circle_id, token, first_name, critical_notes, contacts, active) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'token-a', 'Baba', 'Hard of hearing', '[{"name":"Tendai","relationship":"Son","phone":"+263770000222","secret":"x"}]', true),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'token-b', 'Mai', null, '[]', false);
insert into public.missing_packs (circle_id, description) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Tall, grey hair'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Short');
insert into public.feature_flags (circle_id, module) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'ai'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'ai');
insert into public.companion_settings (circle_id) values
  ('aaaaaaaa-0000-0000-0000-00000000000a'),
  ('bbbbbbbb-0000-0000-0000-00000000000b');
insert into public.ai_messages (circle_id, task, role, content, created_by) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'companion_chat', 'user', 'Hello', '11111111-1111-1111-1111-111111111112'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'companion_chat', 'user', 'Hello', '22222222-2222-2222-2222-222222222221');
insert into public.wellbeing_checkins (circle_id, user_id, week_start, answers, total, shared) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111112', current_date, '{1,1,1,1,1}', 5, false),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111113', current_date, '{3,3,3,3,3}', 15, true);
insert into public.weekly_updates (circle_id, week_start, content) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', current_date, 'Week A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', current_date, 'Week B');
insert into public.guidance_articles (circle_id, slug, category, title, summary, body) values
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'private-b', 'daily', 'Private B', 'Only B', 'Only for circle B');
insert into public.directory_contacts (circle_id, name) values
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Doctor B');

-- 1. Cross circle isolation: Lead A can read nothing that belongs to circle B --
select tests.act_as('11111111-1111-1111-1111-111111111111');

select is((select count(*) from public.circles where id = 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see circle B');
select is(tests.n_in('circle_members', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see circle B members');
select is(tests.n_in('persons', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see person B');
select is(tests.n_in('person_health', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see health B');
select is(tests.n_in('consents', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see consents B');
select is(tests.n_in('people', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see people B');
select is(tests.n_in('life_chapters', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see chapters B');
select is(tests.n_in('medications', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see medicines B');
select is(tests.n_in('medication_logs', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see medicine logs B');
select is(tests.n_in('diary_entries', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see diary B');
select is(tests.n_in('behaviour_logs', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see behaviour B');
select is(tests.n_in('memories', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see memories B');
select is(tests.n_in('media', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see media B');
select is(tests.n_in('playlists', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see playlists B');
select is(tests.n_in('reminders', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see reminders B');
select is(tests.n_in('schedule_events', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see schedule B');
select is(tests.n_in('rota_shifts', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see rota B');
select is(tests.n_in('emergency_cards', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see emergency card B');
select is(tests.n_in('missing_packs', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see missing pack B');
select is(tests.n_in('feature_flags', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see flags B');
select is(tests.n_in('companion_settings', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see companion settings B');
select is(tests.n_in('ai_messages', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see AI messages B');
select is(tests.n_in('weekly_updates', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see weekly updates B');
select is(tests.n_in('guidance_articles', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see private guidance B');
select is(tests.n_in('directory_contacts', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see contacts B');
select is(tests.n_in('audit_log', 'bbbbbbbb-0000-0000-0000-00000000000b'), 0::bigint, 'Lead A cannot see audit B');

-- Writes into another circle are refused.
select throws_ok(
  $$ insert into public.diary_entries (circle_id, kind, note, logged_by) values ('bbbbbbbb-0000-0000-0000-00000000000b', 'note', 'x', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'Lead A cannot write diary into circle B');
select throws_ok(
  $$ insert into public.memories (circle_id, kind, status, submitted_by) values ('bbbbbbbb-0000-0000-0000-00000000000b', 'written', 'pending', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'Lead A cannot add memories to circle B');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('circle-media', 'bbbbbbbb-0000-0000-0000-00000000000b/general/x.png', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'Lead A cannot upload into circle B storage');

update public.persons set full_name = 'Hacked' where circle_id = 'bbbbbbbb-0000-0000-0000-00000000000b';
reset role;
select is((select full_name from public.persons where circle_id = 'bbbbbbbb-0000-0000-0000-00000000000b'), 'Person B', 'Lead A cannot update person B');

-- And the other direction.
select tests.act_as('22222222-2222-2222-2222-222222222221');
select is(tests.n_in('persons', 'aaaaaaaa-0000-0000-0000-00000000000a'), 0::bigint, 'Lead B cannot see person A');
select is(tests.n_in('medications', 'aaaaaaaa-0000-0000-0000-00000000000a'), 0::bigint, 'Lead B cannot see medicines A');
select is(tests.n_in('memories', 'aaaaaaaa-0000-0000-0000-00000000000a'), 0::bigint, 'Lead B cannot see memories A');
select is((select count(*) from public.users_profile where id = '11111111-1111-1111-1111-111111111111'), 0::bigint, 'Lead B cannot see profiles of circle A members');
select is(tests.n('guidance_articles') >= 12, true, 'Lead B sees the global guidance library and its own article');
select throws_ok($$ select public.get_on_duty('aaaaaaaa-0000-0000-0000-00000000000a') $$, 'P0001', null, 'Lead B cannot ask who is on duty in circle A');
reset role;

-- 2. Lead A sees everything in circle A ----------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111111');
select is(tests.n('person_health'), 1::bigint, 'Lead sees health');
select is(tests.n('medications'), 1::bigint, 'Lead sees medicines');
select is(tests.n('consents'), 1::bigint, 'Lead sees consents');
select is(tests.n('memories'), 2::bigint, 'Lead sees approved and pending memories');
select is(tests.n('media'), 2::bigint, 'Lead sees general and safety media');
select is(tests.n('emergency_cards'), 1::bigint, 'Lead sees emergency card');
select is(tests.n('ai_messages'), 1::bigint, 'Lead sees Talk with me transcripts');
select is(tests.n('wellbeing_checkins'), 1::bigint, 'Lead sees only the wellbeing check in that was shared');
select is(tests.n('audit_log') > 0, true, 'Lead sees the audit log');
select lives_ok($$ select public.approve_memory('aaaaaaaa-2222-0000-0000-000000000002') $$, 'Lead can approve a memory');
reset role;

-- 3. Family ------------------------------------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111112');
select is(tests.n('person_health'), 1::bigint, 'Family sees health');
select is(tests.n('medications'), 1::bigint, 'Family sees medicines');
select is(tests.n('diary_entries'), 1::bigint, 'Family sees diary');
select is(tests.n('audit_log'), 0::bigint, 'Family cannot see the audit log');
select is(tests.n('ai_messages'), 1::bigint, 'Family sees only its own AI messages');
select is(tests.n('wellbeing_checkins'), 1::bigint, 'Family sees its own private check in');
select lives_ok(
  $$ insert into public.medications (circle_id, name, dose, times) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Medicine A2', '5 ml', '{20:00}') $$,
  'Family can add a medicine');
update public.feature_flags set enabled = false where circle_id = 'aaaaaaaa-0000-0000-0000-00000000000a';
reset role;
select is((select enabled from public.feature_flags where circle_id = 'aaaaaaaa-0000-0000-0000-00000000000a' and module = 'ai'), true, 'Family cannot switch modules off');

-- 4. Carer without health access ----------------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111113');
select is(tests.n('person_health'), 0::bigint, 'Carer without approval cannot see health');
select is(tests.n('medications'), 0::bigint, 'Carer without approval cannot see medicines');
select is(tests.n('medication_logs'), 0::bigint, 'Carer without approval cannot see medicine logs');
select is(tests.n('emergency_cards'), 0::bigint, 'Carer without approval cannot see the emergency card');
select is(tests.n('weekly_updates'), 0::bigint, 'Carer without approval cannot see weekly updates');
select is(tests.n('diary_entries'), 1::bigint, 'Carer sees the diary for daily logging');
select is(tests.n('rota_shifts'), 1::bigint, 'Carer sees the rota');
select is(tests.n('missing_packs'), 1::bigint, 'Carer sees the missing person pack');
select is(tests.n('media'), 2::bigint, 'Carer sees safety photos');
select lives_ok(
  $$ insert into public.diary_entries (circle_id, kind, score, logged_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'eating', 3, '11111111-1111-1111-1111-111111111113') $$,
  'Carer can log the diary');
select throws_ok(
  $$ insert into public.medication_logs (circle_id, medication_id, scheduled_for, status, logged_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-1111-0000-0000-000000000001', now(), 'given', '11111111-1111-1111-1111-111111111113') $$,
  '42501', null, 'Carer without approval cannot log medicines');
select throws_ok(
  $$ update public.circle_members set health_access = true where user_id = '11111111-1111-1111-1111-111111111113' $$,
  'P0001', 'Only a Lead can change roles or access', 'Carer cannot grant itself health access');
reset role;

-- 5. Carer with health access -------------------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111114');
select is(tests.n('person_health'), 1::bigint, 'Approved carer sees health');
select is(tests.n('medications'), 2::bigint, 'Approved carer sees medicines');
select is(tests.n('emergency_cards'), 1::bigint, 'Approved carer sees the emergency card');
select lives_ok(
  $$ insert into public.medication_logs (circle_id, medication_id, scheduled_for, status, logged_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-1111-0000-0000-000000000001', now(), 'given', '11111111-1111-1111-1111-111111111114') $$,
  'Approved carer can log a medicine given');
select throws_ok(
  $$ insert into public.medications (circle_id, name, dose) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'X', 'Y') $$,
  '42501', null, 'Carers cannot change the medicine list');
reset role;

-- 6. Friend ------------------------------------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111115');
select is(tests.n('persons'), 1::bigint, 'Friend sees the profile');
select is(tests.n('people'), 1::bigint, 'Friend sees My people');
select is(tests.n('person_health'), 0::bigint, 'Friend never sees health');
select is(tests.n('medications'), 0::bigint, 'Friend never sees medicines');
select is(tests.n('medication_logs'), 0::bigint, 'Friend never sees medicine logs');
select is(tests.n('diary_entries'), 0::bigint, 'Friend never sees the diary');
select is(tests.n('behaviour_logs'), 0::bigint, 'Friend never sees the behaviour log');
select is(tests.n('emergency_cards'), 0::bigint, 'Friend never sees the emergency card');
select is(tests.n('missing_packs'), 0::bigint, 'Friend never sees the missing person pack');
select is(tests.n('reminders'), 0::bigint, 'Friend does not see reminders');
select is(tests.n('rota_shifts'), 0::bigint, 'Friend does not see the rota');
select is(tests.n('consents'), 0::bigint, 'Friend does not see consents');
select is(tests.n('media'), 1::bigint, 'Friend sees general media but not safety photos');
select is(tests.n('memories'), 2::bigint, 'Friend sees approved memories only');
select lives_ok(
  $$ insert into public.memories (circle_id, kind, status, title, submitted_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'message', 'pending', 'Hello friend', '11111111-1111-1111-1111-111111111115') $$,
  'Friend can send a message for approval');
select throws_ok(
  $$ insert into public.memories (circle_id, kind, status, title, submitted_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'written', 'approved', 'Sneaky', '11111111-1111-1111-1111-111111111115') $$,
  '42501', null, 'Friend cannot publish straight to the Companion');
select throws_ok(
  $$ select public.create_invite('aaaaaaaa-0000-0000-0000-00000000000a', 'family') $$,
  'P0001', null, 'Friend cannot invite people');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('circle-media', 'aaaaaaaa-0000-0000-0000-00000000000a/safety/x.png', '11111111-1111-1111-1111-111111111115') $$,
  '42501', null, 'Friend cannot upload safety photos');
reset role;

-- 7. Clinician: read only ---------------------------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111116');
select is(tests.n('person_health'), 1::bigint, 'Clinician can read health');
select is(tests.n('medications'), 2::bigint, 'Clinician can read medicines');
select is(tests.n('diary_entries'), 2::bigint, 'Clinician can read the diary');
select throws_ok(
  $$ insert into public.diary_entries (circle_id, kind, logged_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'note', '11111111-1111-1111-1111-111111111116') $$,
  '42501', null, 'Clinician cannot write the diary');
select throws_ok(
  $$ insert into public.memories (circle_id, kind, status, submitted_by) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'written', 'pending', '11111111-1111-1111-1111-111111111116') $$,
  '42501', null, 'Clinician cannot add memories');
reset role;

-- 8. Anonymous visitors --------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.persons $$, '42501', null, 'Anonymous visitors cannot read tables');
select is((public.get_emergency_card('token-a') ->> 'first_name'), 'Baba', 'Public emergency page shows the first name');
select is((public.get_emergency_card('token-a') -> 'contacts' -> 0 ->> 'secret'), null, 'Public page shows only allowed contact fields');
select is(public.get_emergency_card('token-b'), null, 'An inactive card shows nothing');
select is(public.get_emergency_card('wrong'), null, 'A wrong token shows nothing');
reset role;

-- 9. Membership rules --------------------------------------------------------------
select tests.act_as('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$ delete from public.circle_members where user_id = '11111111-1111-1111-1111-111111111111' $$,
  'P0001', 'A circle needs at least one Lead', 'The last Lead cannot leave');
select lives_ok($$ select public.create_invite('aaaaaaaa-0000-0000-0000-00000000000a', 'family') $$, 'Lead can create an invite');
reset role;
create table tests.vars as select code from public.invites where circle_id = 'aaaaaaaa-0000-0000-0000-00000000000a' limit 1;
grant select on tests.vars to authenticated;

select tests.act_as('33333333-3333-3333-3333-333333333331');
select is(
  public.accept_invite((select code from tests.vars)),
  'aaaaaaaa-0000-0000-0000-00000000000a'::uuid,
  'A new user can accept an invite');
select is(tests.n('medications'), 2::bigint, 'The new family member sees medicines');
select throws_ok(
  $$ select public.accept_invite((select code from tests.vars)) $$,
  'P0001', null, 'An invite cannot be used twice');
reset role;

select finish();
rollback;
