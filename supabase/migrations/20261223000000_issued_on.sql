-- 宿題の出題日。作った日とは別の日も選べる
alter table assignments add column issued_on date;
update assignments set issued_on = (created_at at time zone 'Asia/Tokyo')::date;
alter table assignments
  alter column issued_on set default (now() at time zone 'Asia/Tokyo')::date,
  alter column issued_on set not null;

-- 「出題済み」の日付も出題日にする
create or replace view issued_problems with (security_invoker = true) as
  select s.student_id, p.problem_id,
    max(a.issued_on)::timestamp at time zone 'Asia/Tokyo' as last_issued_at, count(*)::int as times
  from public.assignments a
  join public.assignment_students s on s.assignment_id = a.id
  join public.assignment_problems p on p.assignment_id = a.id
  where a.archived_at is null
  group by s.student_id, p.problem_id;

create function create_dated_assignment(
  p_issued_on date, p_id uuid, p_title text, p_problem_ids uuid[], p_student_ids uuid[],
  p_pdfs jsonb, p_due_on date default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  perform public.create_assignment(p_id, p_title, p_problem_ids, p_student_ids, p_pdfs, p_due_on);
  update public.assignments set issued_on = p_issued_on where id = p_id;
end $$;

create function update_dated_assignment(
  p_issued_on date, p_id uuid, p_title text, p_problem_ids uuid[], p_pdfs jsonb,
  p_due_on date default null
) returns text[] language plpgsql security definer set search_path = '' as $$
declare
  v_paths text[];
begin
  -- 教師かどうかは update_assignment が確かめる
  v_paths := public.update_assignment(p_id, p_title, p_problem_ids, p_pdfs, p_due_on);
  update public.assignments set issued_on = p_issued_on where id = p_id;
  return v_paths;
end $$;

revoke execute on function create_dated_assignment, update_dated_assignment from public, anon;
grant execute on function create_dated_assignment, update_dated_assignment
  to authenticated, service_role;
