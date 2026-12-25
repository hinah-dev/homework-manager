-- 問題のタグ。候補は、これまでに付けたタグから作る
alter table problems add column tags text[] not null default '{}';

-- 引数を増やすので、前の save_problem と置き換える
drop function save_problem(text, text, text, text, text, smallint, uuid);

create function save_problem(
  p_subject text, p_unit text, p_title text, p_body text, p_solution text,
  p_difficulty smallint default null, p_id uuid default null, p_tags text[] default '{}'
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_subject uuid;
  v_unit    uuid;
  v_id      uuid := p_id;
  v_tags    text[];
begin
  if trim(p_subject) = '' or trim(p_unit) = '' or trim(p_title) = '' then
    raise exception 'subject, unit and title are required' using errcode = 'check_violation';
  end if;
  -- 空のタグと重複を除く。並びは付けた順のまま
  select coalesce(array_agg(t.tag order by t.n), '{}') into v_tags from (
    select trim(x.tag) as tag, min(x.n) as n
    from unnest(p_tags) with ordinality as x (tag, n)
    where trim(x.tag) <> '' group by trim(x.tag)
  ) as t;

  insert into public.subjects (name) values (trim(p_subject)) on conflict (name) do nothing;
  select id into strict v_subject from public.subjects where name = trim(p_subject);
  insert into public.units (subject_id, name) values (v_subject, trim(p_unit))
    on conflict (subject_id, name) do nothing;
  select id into strict v_unit from public.units where subject_id = v_subject and name = trim(p_unit);

  if v_id is null then
    insert into public.problems (unit_id, title, body_md, difficulty, tags)
      values (v_unit, trim(p_title), p_body, p_difficulty, v_tags) returning id into v_id;
  else
    update public.problems
      set unit_id = v_unit, title = trim(p_title), body_md = p_body,
          difficulty = p_difficulty, tags = v_tags, updated_at = now()
      where id = v_id;
    if not found then
      raise exception 'problem not found' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.solutions (problem_id, body_md) values (v_id, p_solution)
    on conflict (problem_id) do update set body_md = excluded.body_md, updated_at = now();
  return v_id;
end $$;

revoke execute on function save_problem from public, anon;
grant execute on function save_problem to authenticated, service_role;
