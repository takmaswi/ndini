-- Database functions: circle setup, alerts, medicine checks, approvals, search, deletion.
begin;
create extension if not exists pgtap with schema extensions;

select plan(41);

create schema tests;
grant usage on schema tests to authenticated, anon;
create function tests.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on all functions in schema tests to authenticated;
create table tests.vars (name text primary key, value text);
grant all on tests.vars to authenticated;

insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at) values
  ('44444444-4444-4444-4444-444444444441', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'family@test.local', now(), now()),
  ('44444444-4444-4444-4444-444444444442', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carer@test.local', now(), now()),
  ('44444444-4444-4444-4444-444444444443', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'friend@test.local', now(), now()),
  ('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'self@test.local', now(), now());

-- create_circle: family path ----------------------------------------------------
select tests.act_as('44444444-4444-4444-4444-444444444441');
select throws_ok(
  $$ select public.create_circle('family', '{"full_name":"Baba Test"}'::jsonb, '{}'::jsonb, null) $$,
  'P0001', 'Consent details are needed', 'Family setup needs consent details');
insert into tests.vars values ('circle', public.create_circle(
  'family',
  '{"full_name":"Baba Test","preferred_name":"Baba"}'::jsonb,
  '{"display_name":"Rudo","relationship":"Daughter","phone":"+263770000001"}'::jsonb,
  '{"basis":"family_on_behalf","method":"Agreed at home","given_by_name":"Rudo"}'::jsonb
)::text);
select is((select role::text from public.circle_members where circle_id = (select value::uuid from tests.vars where name = 'circle')), 'lead', 'Family creator becomes Lead');
select is((select count(*) from public.feature_flags where circle_id = (select value::uuid from tests.vars where name = 'circle')), 11::bigint, 'All modules get a feature flag');
select is((select enabled from public.feature_flags where circle_id = (select value::uuid from tests.vars where name = 'circle') and module = 'ai'), true, 'AI module is on by default');
select is((select (tiles ->> 'talk')::boolean from public.companion_settings where circle_id = (select value::uuid from tests.vars where name = 'circle')), false, 'Talk with me tile is off by default');
select is((select basis::text from public.consents where circle_id = (select value::uuid from tests.vars where name = 'circle')), 'family_on_behalf', 'Consent basis is recorded');
select is((select given_by from public.consents where circle_id = (select value::uuid from tests.vars where name = 'circle')), '44444444-4444-4444-4444-444444444441'::uuid, 'Consent records who gave it');
select is((select active from public.emergency_cards where circle_id = (select value::uuid from tests.vars where name = 'circle')), false, 'Emergency card starts switched off');
select is((select first_name from public.emergency_cards where circle_id = (select value::uuid from tests.vars where name = 'circle')), 'Baba', 'Emergency card uses the preferred first name');

-- Invite a carer; carer joins without health access.
insert into tests.vars values ('code', (public.create_invite((select value::uuid from tests.vars where name = 'circle'), 'carer')).code);
reset role;
select tests.act_as('44444444-4444-4444-4444-444444444442');
select is((public.preview_invite((select value from tests.vars where name = 'code')) ->> 'role'), 'carer', 'Invite preview shows the role');
select is(public.accept_invite((select value from tests.vars where name = 'code'), 'Chipo', 'Carer', '+263770000002'),
  (select value::uuid from tests.vars where name = 'circle'), 'Carer accepts the invite');
select is((select health_access from public.circle_members where user_id = '44444444-4444-4444-4444-444444444442'), false, 'Carer joins without health access');
reset role;

-- Lead approves carer health access.
select tests.act_as('44444444-4444-4444-4444-444444444441');
update public.circle_members set health_access = true where user_id = '44444444-4444-4444-4444-444444444442';
select is((select health_access from public.circle_members where user_id = '44444444-4444-4444-4444-444444444442'), true, 'Lead can approve carer health access');

-- Medicines and the missed dose check.
insert into public.medications (circle_id, name, dose, times)
values ((select value::uuid from tests.vars where name = 'circle'), 'Test tablet', '1 tablet',
        array[((now() at time zone 'Africa/Harare') - interval '2 hours')::time]);
reset role;
select ok(private.check_medicines() >= 1, 'A dose two hours late with nothing logged raises an alert');
select is(private.check_medicines(), 0, 'The same late dose alerts only once');
select is((select count(*) from public.notifications where type = 'medicine_not_logged' and user_id = '44444444-4444-4444-4444-444444444441'), 1::bigint, 'The Lead is told about the late dose');
select is((select count(*) from public.notifications where type = 'medicine_not_logged' and user_id = '44444444-4444-4444-4444-444444444442'), 1::bigint, 'The approved carer is told about the late dose');

-- Logging a refusal notifies others but not the person who logged it.
select tests.act_as('44444444-4444-4444-4444-444444444442');
insert into public.medication_logs (circle_id, medication_id, scheduled_for, status, logged_by)
select circle_id, id, now(), 'refused', '44444444-4444-4444-4444-444444444442' from public.medications where name = 'Test tablet';
reset role;
select is((select count(*) from public.notifications where type = 'medicine_missed' and user_id = '44444444-4444-4444-4444-444444444441'), 1::bigint, 'Lead is told a medicine was refused');
select is((select count(*) from public.notifications where type = 'medicine_missed' and user_id = '44444444-4444-4444-4444-444444444442'), 0::bigint, 'The carer who logged it is not notified');

-- Notification preferences are respected.
insert into public.notification_preferences (user_id, circle_id, prefs)
values ('44444444-4444-4444-4444-444444444441', (select value::uuid from tests.vars where name = 'circle'), '{"approvals": false}');

-- Distress alert reaches the carer on duty and the Leads.
insert into public.rota_shifts (circle_id, member_id, carer_name, starts_at, ends_at)
select circle_id, id, 'Chipo', now() - interval '1 hour', now() + interval '1 hour'
from public.circle_members where user_id = '44444444-4444-4444-4444-444444444442';
select tests.act_as('44444444-4444-4444-4444-444444444441');
select is((public.get_on_duty((select value::uuid from tests.vars where name = 'circle')) ->> 'name'), 'Chipo', 'The carer on the rota is on duty');
select is(public.raise_alert((select value::uuid from tests.vars where name = 'circle'), 'distress', 'Said they want to go home'), 2, 'Distress alert goes to the Lead and the carer on duty');

-- Memory approval turns songs into tracks.
insert into public.playlists (circle_id, name) values ((select value::uuid from tests.vars where name = 'circle'), 'Favourites');
insert into public.media (circle_id, storage_path, kind, uploaded_by)
values ((select value::uuid from tests.vars where name = 'circle'), (select value from tests.vars where name = 'circle') || '/general/song.mp3', 'audio', '44444444-4444-4444-4444-444444444441');
insert into public.memories (circle_id, kind, status, title, media_id, submitted_by)
select circle_id, 'song', 'pending', 'Amazing Grace', id, '44444444-4444-4444-4444-444444444441' from public.media where storage_path like '%song.mp3';
select lives_ok(
  $$ select public.approve_memory(
       (select id from public.memories where title = 'Amazing Grace'),
       'A favourite hymn', null, null,
       (select id from public.playlists where name = 'Favourites'), false, null) $$,
  'Lead approves the song into a playlist');
select is((select count(*) from public.tracks where title = 'Amazing Grace'), 1::bigint, 'The approved song becomes a track');
select is((select status::text from public.memories where title = 'Amazing Grace'), 'approved', 'The memory is approved');
reset role;
select is((select count(*) from public.notifications where type = 'approval_needed' and user_id = '44444444-4444-4444-4444-444444444441'), 0::bigint, 'A Lead who switched off approval alerts gets none');

-- Guidance search.
select tests.act_as('44444444-4444-4444-4444-444444444441');
select is((select slug from public.search_guidance('how can I help him drink more water', null, 3) limit 1), 'eating-and-drinking', 'Search finds the eating and drinking article');
select is((select count(*) from public.search_guidance('zzzz qqqq', null, 3)), 0::bigint, 'Search returns nothing for unknown words');

-- Summary numbers.
insert into public.diary_entries (circle_id, kind, score, logged_by) values
  ((select value::uuid from tests.vars where name = 'circle'), 'sleep', 2, '44444444-4444-4444-4444-444444444441'),
  ((select value::uuid from tests.vars where name = 'circle'), 'sleep', 4, '44444444-4444-4444-4444-444444444441');
select is((public.circle_summary((select value::uuid from tests.vars where name = 'circle'), current_date - 7, current_date) -> 'diary' -> 'sleep' ->> 'average'), '3.0', 'Summary averages diary scores');
select is((public.circle_summary((select value::uuid from tests.vars where name = 'circle'), current_date - 7, current_date) -> 'medicines' ->> 'refused'), '1', 'Summary counts refused medicines');
reset role;

-- Self setup: the person owns their profile.
select tests.act_as('44444444-4444-4444-4444-444444444444');
insert into tests.vars values ('self', public.create_circle(
  'self',
  '{"full_name":"Tafadzwa Moyo","preferred_name":"Taffy","favourite_things":["Tea","Football","Hymns"],"call_person":{"name":"Nyasha","relationship":"Sister","phone":"+263770000009"}}'::jsonb,
  '{}'::jsonb,
  '{"basis":"self","method":"In the app"}'::jsonb
)::text);
select is((select owner_user_id from public.persons where circle_id = (select value::uuid from tests.vars where name = 'self')), '44444444-4444-4444-4444-444444444444'::uuid, 'Self setup makes the person the owner');
select is((select array_length(favourite_things, 1) from public.persons where circle_id = (select value::uuid from tests.vars where name = 'self')), 3, 'Three favourite things are saved');
select is((select name from public.people where circle_id = (select value::uuid from tests.vars where name = 'self')), 'Nyasha', 'The person to call is saved');
reset role;

-- Friend path: friend role that can manage, never health.
select tests.act_as('44444444-4444-4444-4444-444444444443');
insert into tests.vars values ('friend', public.create_circle('friend', '{"full_name":"Sekuru Test"}'::jsonb, '{"relationship":"Neighbour"}'::jsonb, null)::text);
select is((select role::text || ':' || can_manage::text from public.circle_members where circle_id = (select value::uuid from tests.vars where name = 'friend')), 'friend:true', 'Friend who starts a profile can manage it');
reset role;

-- AI usage and the weekly notice are for the service role only.
select tests.act_as('44444444-4444-4444-4444-444444444441');
select throws_ok($$ select public.record_ai_usage((select value::uuid from tests.vars where name = 'circle'), 10, 1) $$,
  '42501', null, 'Members cannot add AI spend');
select throws_ok($$ select public.notify_weekly_update((select value::uuid from tests.vars where name = 'circle')) $$,
  '42501', null, 'Members cannot send the weekly notice');
reset role;
select is(public.record_ai_usage((select value::uuid from tests.vars where name = 'circle'), 100, 0.25), 0.25::numeric, 'First AI request starts the monthly total');
select is(public.record_ai_usage((select value::uuid from tests.vars where name = 'circle'), 50, 0.5), 0.75::numeric, 'Later requests add to the monthly total');
select is((select requests from public.ai_usage where circle_id = (select value::uuid from tests.vars where name = 'circle')), 2, 'Requests are counted');
select ok(public.notify_weekly_update((select value::uuid from tests.vars where name = 'circle')) >= 1, 'Weekly notice reaches members who can see health details');

-- Delete circle.
select tests.act_as('44444444-4444-4444-4444-444444444441');
select throws_ok($$ select public.delete_circle((select value::uuid from tests.vars where name = 'circle'), 'wrong name') $$,
  'P0001', 'The name you typed does not match', 'Deleting needs the exact circle name');
select lives_ok($$ select public.delete_circle((select value::uuid from tests.vars where name = 'circle'), (select name from public.circles where id = (select value::uuid from tests.vars where name = 'circle'))) $$,
  'A Lead can delete the circle');
reset role;

select finish();
rollback;
