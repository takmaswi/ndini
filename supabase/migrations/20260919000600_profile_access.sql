-- Family members help build the profile, and setup progress can be saved by
-- anyone who is allowed to work through the setup sections.

create policy persons_update_family on public.persons for update to authenticated
  using (private.is_circle_member(circle_id, array['family']::public.member_role[]))
  with check (private.is_circle_member(circle_id, array['family']::public.member_role[]));

create or replace function public.mark_setup(p_circle uuid, p_section text, p_state text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_progress jsonb;
begin
  if not (private.can_manage(p_circle) or private.is_circle_member(p_circle, array['lead', 'family']::public.member_role[])) then
    raise exception 'Not allowed';
  end if;
  if p_section not in ('identity', 'people', 'chapters', 'likes', 'routine', 'moods', 'health', 'emergency', 'companion') then
    raise exception 'Unknown section';
  end if;
  if p_state not in ('done', 'skipped') then
    raise exception 'Unknown state';
  end if;
  update public.circles
     set setup_progress = setup_progress || jsonb_build_object(p_section, p_state)
   where id = p_circle
  returning setup_progress into v_progress;
  return v_progress;
end;
$$;
revoke all on function public.mark_setup(uuid, text, text) from public, anon;
grant execute on function public.mark_setup(uuid, text, text) to authenticated;
