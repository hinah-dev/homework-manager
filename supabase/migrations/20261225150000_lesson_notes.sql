-- 宿題ごと、生徒ごとの記録。今の学習状況と、次回の宿題の方針
alter table assignment_students
  add column progress  text not null default '' check (char_length(progress) <= 4000),
  add column next_plan text not null default '' check (char_length(next_plan) <= 4000);

-- 宿題の表は、直接には書き換えられない。記録も、持ち主かどうかを確かめる関数で書く
create function save_lesson_note(
  p_assignment_id uuid, p_student_id uuid, p_progress text, p_next_plan text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  update public.assignment_students set progress = p_progress, next_plan = p_next_plan
    where assignment_id = p_assignment_id and student_id = p_student_id
      and exists (
        select 1 from public.assignments a
        where a.id = p_assignment_id and a.owner_id = auth.uid());
  if not found then
    raise exception 'assignment not found' using errcode = 'no_data_found';
  end if;
end $$;

revoke execute on function save_lesson_note from public, anon;
grant execute on function save_lesson_note to authenticated, service_role;
