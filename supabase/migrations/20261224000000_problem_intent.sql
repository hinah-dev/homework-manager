-- 出題意図。教師だけが見るメモで、PDFには載せない
alter table problems add column intent text not null default '';

-- save_sourced_problem に出題意図を足したもの
create function save_problem_with_intent(
  p_intent text, p_subject text, p_unit text, p_title text, p_body text, p_solution text,
  p_source_school text, p_adapted boolean, p_source_year smallint default null,
  p_difficulty smallint default null, p_id uuid default null, p_tags text[] default '{}'
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_id uuid := public.save_sourced_problem(
    p_subject, p_unit, p_title, p_body, p_solution, p_source_school, p_adapted,
    p_source_year, p_difficulty, p_id, p_tags);
begin
  update public.problems set intent = trim(p_intent) where id = v_id;
  return v_id;
end $$;
revoke execute on function save_problem_with_intent from public, anon;
grant execute on function save_problem_with_intent to authenticated, service_role;

-- 完全に消した問題は題名と番号だけを残すので、出題意図も空にする
create function clear_purged_intent() returns trigger language plpgsql set search_path = '' as $$
begin
  new.intent := '';
  return new;
end $$;
revoke execute on function clear_purged_intent from public, anon;
create trigger clear_purged_intent before update of purged_at on problems
  for each row when (new.purged_at is not null) execute function clear_purged_intent();
