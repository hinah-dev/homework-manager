-- 宿題と生徒もゴミ箱へ移せるようにする。null でなければゴミ箱の中。
-- 生徒をゴミ箱へ移すと、その生徒の宿題も一覧に出さない。完全に消すのは delete_assignments と delete_student
alter table assignments add column archived_at timestamptz;
alter table students add column archived_at timestamptz;

create function set_assignment_trashed(p_id uuid, p_trashed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  update public.assignments set archived_at = case when p_trashed then now() end where id = p_id;
  if not found then
    raise exception 'assignment not found' using errcode = 'no_data_found';
  end if;
end $$;
revoke execute on function set_assignment_trashed from public, anon;
grant execute on function set_assignment_trashed to authenticated, service_role;

-- ゴミ箱に入れた宿題は、出題済みに数えない
create or replace view issued_problems with (security_invoker = true) as
  select s.student_id, p.problem_id, max(a.created_at) as last_issued_at, count(*)::int as times
  from public.assignments a
  join public.assignment_students s on s.assignment_id = a.id
  join public.assignment_problems p on p.assignment_id = a.id
  where a.archived_at is null
  group by s.student_id, p.problem_id;
