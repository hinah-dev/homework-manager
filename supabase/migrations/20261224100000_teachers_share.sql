-- 先生を増やす。生徒と宿題は先生ごとに分け、問題は作った先生が選んだものだけを共有する

-- 先生を追加できる人 (Admin) と、使えなくした日時。
-- full_name は、作成者として問題と解答のPDFに載る名前
alter table teachers
  add column is_admin    boolean not null default false,
  add column disabled_at timestamptz;
update teachers set is_admin = true where (select count(*) from teachers) = 1;

create or replace function is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teachers where user_id = auth.uid() and disabled_at is null)
$$;
create function is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teachers where user_id = auth.uid() and is_admin and disabled_at is null)
$$;

create function set_teacher_disabled(p_user_id uuid, p_disabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'not an admin' using errcode = 'insufficient_privilege';
  end if;
  -- 自分やほかのAdminを止めて、誰も管理できなくなるのを防ぐ
  update public.teachers set disabled_at = case when p_disabled then now() end
    where user_id = p_user_id and not is_admin;
  if not found then
    raise exception 'teacher not found' using errcode = 'no_data_found';
  end if;
end $$;

-- 持ち主。これまでのものは、すべて最初の先生のもの
do $$ declare t text; begin
  foreach t in array array['students','problems','assignments','visuals'] loop
    execute format(
      'alter table %I add column owner_id uuid references teachers (user_id) default auth.uid()', t);
    execute format(
      'update %I set owner_id = (select user_id from teachers order by is_admin desc limit 1)', t);
    execute format('alter table %I alter column owner_id set not null', t);
    execute format('create index on %I (owner_id)', t);
  end loop;
end $$;
alter table problems add column shared boolean not null default false;

-- 自分の宿題で出したことがある問題か。共有が終わっても、宿題の記録では読めるようにする
create function issued_by_me(p_problem_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignment_problems ap
    join public.assignments a on a.id = ap.assignment_id
    where ap.problem_id = p_problem_id and a.owner_id = auth.uid())
$$;

-- 同じ名前の科目と単元は、先生どうしで共用する
alter policy teacher_all on students
  using ((select public.is_teacher()) and owner_id = (select auth.uid()))
  with check ((select public.is_teacher()) and owner_id = (select auth.uid()));
alter policy teacher_all on visuals
  using ((select public.is_teacher()) and owner_id = (select auth.uid()))
  with check ((select public.is_teacher()) and owner_id = (select auth.uid()));
alter policy teacher_all on problems
  using ((select public.is_teacher()) and owner_id = (select auth.uid()))
  with check ((select public.is_teacher()) and owner_id = (select auth.uid()));
create policy read_shared on problems for select to authenticated
  using (
    (select public.is_teacher())
    and ((shared and archived_at is null) or public.issued_by_me(id))
  );
-- 解答は、読める問題のものだけを読め、自分の問題のものだけを書ける
alter policy teacher_all on solutions
  using (problem_id in (select id from public.problems where owner_id = (select auth.uid())))
  with check (problem_id in (select id from public.problems where owner_id = (select auth.uid())));
create policy read_shared on solutions for select to authenticated
  using (problem_id in (select id from public.problems));

alter policy teacher_read on assignments
  using ((select public.is_teacher()) and owner_id = (select auth.uid()));
alter policy teacher_add on assignments
  with check ((select public.is_teacher()) and owner_id = (select auth.uid()));
-- 宿題に付くものは、宿題を読める先生だけが読み書きできる
do $$ declare t text; begin
  foreach t in array array['assignment_problems','assignment_students','assignment_pdfs'] loop
    execute format('alter policy teacher_read on %I using (assignment_id in (select id from public.assignments))', t);
    execute format('alter policy teacher_add on %I with check (assignment_id in (select id from public.assignments))', t);
  end loop;
end $$;
alter policy teacher_all on assignment_results
  using (assignment_id in (select id from public.assignments))
  with check (assignment_id in (select id from public.assignments));

-- 作成者の名前を出すため、先生どうしは互いの行を読める
create policy read_colleagues on teachers for select to authenticated
  using ((select public.is_teacher()));

-- 宿題を直す関数は RLS を通らないので、持ち主かどうかを表の側で確かめる
create function check_owner() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and old.owner_id <> auth.uid() then
    raise exception 'not the owner' using errcode = 'insufficient_privilege';
  end if;
  return coalesce(new, old);
end $$;
create trigger check_owner before update or delete on assignments
  for each row execute function check_owner();
create trigger check_owner before update or delete on students
  for each row execute function check_owner();

-- 宿題には、同じ先生の生徒と、その先生が使える問題だけを入れられる
create function check_assignment_student() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.assignments a join public.students s on s.owner_id = a.owner_id
    where a.id = new.assignment_id and s.id = new.student_id
  ) then
    raise exception 'student not found' using errcode = 'foreign_key_violation';
  end if;
  return new;
end $$;
create function check_assignment_problem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.assignments a, public.problems p
    where a.id = new.assignment_id and p.id = new.problem_id and (
      p.owner_id = a.owner_id
      or (p.shared and p.archived_at is null)
      or exists (
        select 1 from public.assignment_problems o
        join public.assignments b on b.id = o.assignment_id
        where o.problem_id = p.id and b.owner_id = a.owner_id
      )
    )
  ) then
    raise exception 'problem not found' using errcode = 'foreign_key_violation';
  end if;
  return new;
end $$;
create trigger check_assignment_student before insert on assignment_students
  for each row execute function check_assignment_student();
create trigger check_assignment_problem before insert on assignment_problems
  for each row execute function check_assignment_problem();

-- ほかの先生が出した問題も「出題済み」と分かるよう、RLS を通さずに purge_problems を呼ぶ。
-- 渡すのは自分の問題だけにする
create function purge_own_problems(p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = 'insufficient_privilege';
  end if;
  perform public.purge_problems(array(
    select id from public.problems where id = any (p_ids) and owner_id = auth.uid()));
end $$;

revoke execute on function is_admin, set_teacher_disabled, issued_by_me, purge_own_problems,
  check_owner, check_assignment_student, check_assignment_problem from public, anon;
grant execute on function is_admin, set_teacher_disabled, issued_by_me, purge_own_problems
  to authenticated, service_role;

-- ファイルは自分のものだけ。画像は、読める問題に載っているものも読める
alter policy teacher_read on storage.objects using (
  bucket_id in ('images', 'pdfs') and (select public.is_teacher())
  and owner_id = (select auth.uid()::text));
create policy read_shared_images on storage.objects for select to authenticated using (
  bucket_id = 'images' and (select public.is_teacher()) and exists (
    select 1 from public.problems p left join public.solutions s on s.problem_id = p.id
    where position(objects.name in p.body_md) > 0 or position(objects.name in s.body_md) > 0
  )
);
alter policy teacher_clean_up on storage.objects using (
  bucket_id = 'pdfs' and (select public.is_teacher()) and owner_id = (select auth.uid()::text)
  and not exists (select 1 from public.assignment_pdfs p where p.storage_path = objects.name)
);
