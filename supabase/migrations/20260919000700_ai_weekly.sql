-- Helpers the Edge Functions call with the service role.

-- Adds one AI request to the circle's monthly usage and returns the new monthly spend.
create or replace function public.record_ai_usage(p_circle uuid, p_tokens integer, p_cost numeric)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare v_total numeric;
begin
  insert into public.ai_usage (circle_id, month, requests, tokens, cost_usd)
  values (p_circle, date_trunc('month', now())::date, 1, greatest(coalesce(p_tokens, 0), 0), greatest(coalesce(p_cost, 0), 0))
  on conflict (circle_id, month) do update
    set requests = public.ai_usage.requests + 1,
        tokens = public.ai_usage.tokens + excluded.tokens,
        cost_usd = public.ai_usage.cost_usd + excluded.cost_usd
  returning cost_usd into v_total;
  return v_total;
end;
$$;
revoke all on function public.record_ai_usage(uuid, integer, numeric) from public, anon, authenticated;
grant execute on function public.record_ai_usage(uuid, integer, numeric) to service_role;

-- Tells members who can see health details that the weekly update is ready.
create or replace function public.notify_weekly_update(p_circle uuid)
returns integer
language sql
security definer
set search_path = ''
as $$
  select private.notify(
    p_circle, 'weekly_update', 'weekly', '{}'::jsonb, '/c/' || p_circle || '/weekly',
    array['lead', 'family', 'carer', 'clinician']::public.member_role[], true
  );
$$;
revoke all on function public.notify_weekly_update(uuid) from public, anon, authenticated;
grant execute on function public.notify_weekly_update(uuid) to service_role;
