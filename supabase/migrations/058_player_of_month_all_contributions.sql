-- Count completed appearances, ratings received, approved goals and MVP wins.
-- Keep the return shape so existing clients can use the updated calculation.
create or replace function public.get_player_of_month(
  p_group_id uuid,
  p_month date default date_trunc('month',current_date)::date
)
returns table(user_id uuid,first_name text,last_name text,avg_rating numeric,rating_count bigint,mvp_count bigint,games_count bigint,score numeric)
language sql stable security definer set search_path=public as $$
  with month_matches as (
    select m.id from public.matches m
    where m.group_id=p_group_id and m.status='completed'
      and m.match_date>=date_trunc('month',p_month)::date
      and m.match_date<(date_trunc('month',p_month)+interval '1 month')::date
  ), ratings as (
    select pr.rated_user_id user_id,avg(pr.overall_rating)::numeric(4,2) avg_rating,count(*) rating_count
    from public.player_ratings pr join month_matches mm on mm.id=pr.match_id
    group by pr.rated_user_id
  ), mvps as (
    select winner.user_id,count(*) mvp_count from month_matches mm
    cross join lateral (select public.get_match_mvp_winner(mm.id) user_id) winner
    where winner.user_id is not null group by winner.user_id
  ), games as (
    select mr.user_id,count(*) games_count
    from public.match_registrations mr join month_matches mm on mm.id=mr.match_id
    where mr.registration_status='confirmed' and mr.attended=true group by mr.user_id
  ), goals as (
    select ge.scorer_user_id user_id,count(*) goals_count
    from public.goal_events ge join month_matches mm on mm.id=ge.match_id
    where ge.status='approved' group by ge.scorer_user_id
  )
  select p.id,p.first_name,p.last_name,
    coalesce(r.avg_rating,0),coalesce(r.rating_count,0),coalesce(v.mvp_count,0),coalesce(g.games_count,0),
    (coalesce(r.rating_count,0)+coalesce(g.games_count,0)*2+
      coalesce(go.goals_count,0)*3+coalesce(v.mvp_count,0)*5)::numeric
  from public.profiles p
  join public.group_members gm on gm.user_id=p.id and gm.group_id=p_group_id and gm.status='active'
  left join ratings r on r.user_id=p.id
  left join mvps v on v.user_id=p.id
  left join games g on g.user_id=p.id
  left join goals go on go.user_id=p.id
  where public.is_group_member(p_group_id)
    and (coalesce(r.rating_count,0)+coalesce(v.mvp_count,0)+coalesce(g.games_count,0)+coalesce(go.goals_count,0)>0)
  order by 8 desc,6 desc,coalesce(go.goals_count,0) desc,7 desc,5 desc,p.id
  limit 1;
$$;
revoke all on function public.get_player_of_month(uuid,date) from public,anon;
grant execute on function public.get_player_of_month(uuid,date) to authenticated;

-- Use the same completed-match window for the goals boards and overall ranking.
create or replace function public.get_group_goal_leaderboard(p_group_id uuid,p_month date default null)
returns table(user_id uuid,first_name text,last_name text,goals bigint)
language sql stable security definer set search_path=public as $$
  select ge.scorer_user_id,p.first_name,p.last_name,count(*) goals
  from public.goal_events ge
  join public.matches m on m.id=ge.match_id
  join public.profiles p on p.id=ge.scorer_user_id
  where m.group_id=p_group_id and m.status='completed' and ge.status='approved'
    and public.is_group_member(p_group_id)
    and (p_month is null or (m.match_date>=date_trunc('month',p_month)::date
      and m.match_date<(date_trunc('month',p_month)+interval '1 month')::date))
  group by ge.scorer_user_id,p.first_name,p.last_name
  order by goals desc,p.first_name,p.last_name,ge.scorer_user_id;
$$;
revoke all on function public.get_group_goal_leaderboard(uuid,date) from public,anon;
grant execute on function public.get_group_goal_leaderboard(uuid,date) to authenticated;
