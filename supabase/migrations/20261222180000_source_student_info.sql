-- 参考にした過去問など。解答のPDFに「東大 2026年 参考」のように載せる。adapted なら「改」
alter table problems
  add column source_school text     not null default '',
  add column source_year   smallint check (source_year between 1900 and 2200),
  add column adapted       boolean  not null default false;

-- save_problem に参考元を足したもの。公開中の版が使っている save_problem は、そのまま残す
create function save_sourced_problem(
  p_subject text, p_unit text, p_title text, p_body text, p_solution text,
  p_source_school text, p_adapted boolean, p_source_year smallint default null,
  p_difficulty smallint default null, p_id uuid default null, p_tags text[] default '{}'
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_id     uuid := public.save_problem(
    p_subject, p_unit, p_title, p_body, p_solution, p_difficulty, p_id, p_tags);
  v_school text := trim(p_source_school);
begin
  update public.problems
    set source_school = v_school,
        source_year = case when v_school <> '' then p_source_year end,
        adapted = v_school <> '' and p_adapted
    where id = v_id;
  return v_id;
end $$;
revoke execute on function save_sourced_problem from public, anon;
grant execute on function save_sourced_problem to authenticated, service_role;

-- 生徒の担当科目、週のコマ数、志望校と目標のタグ
alter table students
  add column teaching_subjects text[] not null default '{}',
  add column weekly_lessons    numeric(4, 1) check (weekly_lessons >= 0),
  add column tags              text[] not null default '{}';
