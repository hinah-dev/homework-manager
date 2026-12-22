-- 授業での取り扱いが終わった日時。null なら取り扱い中
alter table assignments add column closed_at timestamptz;

-- 宿題の表は、直接には書き換えられない。直す、終える、消すは、次の関数だけで行う。
-- 使わなくなったPDFの場所を返すので、呼んだ側が保存場所から消す

create function set_assignment_closed(p_id uuid, p_closed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  update public.assignments set closed_at = case when p_closed then now() end where id = p_id;
  if not found then
    raise exception 'assignment not found' using errcode = 'no_data_found';
  end if;
end $$;

-- 続けて出す問題に付けた理解度は残す
create function update_assignment(
  p_id uuid, p_title text, p_problem_ids uuid[], p_pdfs jsonb, p_due_on date default null
) returns text[] language plpgsql security definer set search_path = '' as $$
declare
  v_paths text[];
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(cardinality(p_problem_ids), 0) = 0 or trim(p_title) = '' then
    raise exception 'title and problems are required' using errcode = 'check_violation';
  end if;
  update public.assignments set title = trim(p_title), due_on = p_due_on where id = p_id;
  if not found then
    raise exception 'assignment not found' using errcode = 'no_data_found';
  end if;

  delete from public.assignment_results
    where assignment_id = p_id and problem_id <> all (p_problem_ids);
  delete from public.assignment_problems
    where assignment_id = p_id and problem_id <> all (p_problem_ids);
  -- 並べ替えの途中で順番が重ならないよう、いったん負の数にする
  update public.assignment_problems set position = -position where assignment_id = p_id;
  insert into public.assignment_problems (assignment_id, problem_id, position)
    select p_id, x.id, x.n from unnest(p_problem_ids) with ordinality as x (id, n)
    on conflict (assignment_id, problem_id) do update set position = excluded.position;

  select coalesce(array_agg(storage_path), '{}') into v_paths
    from public.assignment_pdfs where assignment_id = p_id;
  delete from public.assignment_pdfs where assignment_id = p_id;
  insert into public.assignment_pdfs (assignment_id, kind, storage_path)
    select p_id, e.key, e.value from jsonb_each_text(p_pdfs) as e;
  return v_paths;
end $$;

create function delete_assignments(p_ids uuid[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_paths text[];
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  select coalesce(array_agg(storage_path), '{}') into v_paths
    from public.assignment_pdfs where assignment_id = any (p_ids);
  delete from public.assignment_results where assignment_id = any (p_ids);
  delete from public.assignment_pdfs where assignment_id = any (p_ids);
  delete from public.assignment_students where assignment_id = any (p_ids);
  delete from public.assignment_problems where assignment_id = any (p_ids);
  delete from public.assignments where id = any (p_ids);
  return v_paths;
end $$;

-- 生徒と、その生徒だけに出した宿題を消す。ほかの生徒にも出した宿題からは、この生徒だけを外す
create function delete_student(p_id uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_paths text[];
begin
  v_paths := public.delete_assignments(array(
    select s.assignment_id from public.assignment_students s
    where s.student_id = p_id and not exists (
      select 1 from public.assignment_students o
      where o.assignment_id = s.assignment_id and o.student_id <> p_id
    )
  ));
  delete from public.assignment_results where student_id = p_id;
  delete from public.assignment_students where student_id = p_id;
  delete from public.students where id = p_id;
  return v_paths;
end $$;

revoke execute on function
  set_assignment_closed, update_assignment, delete_assignments, delete_student from public, anon;
grant execute on function
  set_assignment_closed, update_assignment, delete_assignments, delete_student
  to authenticated, service_role;
