-- 1問に複数のジャンルを付ける。1つ目は今までどおり unit_id で表し、2つ目からをここに名前で持つ
alter table problems add column more_genres text[] not null default '{}';

-- save_problem_with_intent の、ジャンルを複数渡せるもの。空と重複は除く
create function save_problem_with_genres(
  p_genres text[], p_intent text, p_subject text, p_title text, p_body text, p_solution text,
  p_source_school text, p_adapted boolean, p_source_year smallint default null,
  p_difficulty smallint default null, p_id uuid default null, p_tags text[] default '{}'
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_genres text[] := array(
    select g from (
      select trim(name) as g, min(n) as n
        from unnest(p_genres) with ordinality as t (name, n) group by trim(name)
    ) named where g <> '' order by n);
  v_id uuid;
begin
  if cardinality(v_genres) = 0 then
    raise exception 'genre is required' using errcode = 'check_violation';
  end if;
  v_id := public.save_problem_with_intent(
    p_intent, p_subject, v_genres[1], p_title, p_body, p_solution, p_source_school, p_adapted,
    p_source_year, p_difficulty, p_id, p_tags);
  update public.problems set more_genres = v_genres[2:] where id = v_id;
  return v_id;
end $$;
revoke execute on function save_problem_with_genres from public, anon;
grant execute on function save_problem_with_genres to authenticated, service_role;
