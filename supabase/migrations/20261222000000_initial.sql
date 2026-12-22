-- 初期版: 教師1人だけが使う、問題の管理とPDF作成

-- ログインできる教師。新規登録は Supabase の設定で止める
create table teachers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- 生徒はログインしない。教師が登録するだけ
create table students (
  id           uuid primary key default gen_random_uuid(),
  display_name text not null,
  discord_name text,
  memo         text not null default '',
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

create table subjects (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  sort_order int  not null default 0
);
create table units (
  id         uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects (id),
  name       text not null,
  sort_order int  not null default 0,
  unique (subject_id, name)
);

create table problems (
  id          uuid primary key default gen_random_uuid(),
  unit_id     uuid not null references units (id),
  title       text not null,
  body_md     text not null default '',
  difficulty  smallint check (difficulty between 1 and 5),
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table solutions (
  problem_id uuid primary key references problems (id) on delete cascade,
  body_md    text not null default '',
  updated_at timestamptz not null default now()
);

-- 課題 = 1回の出題。作成後は変更せず、これがそのまま履歴になる
create table assignments (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  due_on     date,
  created_at timestamptz not null default now()
);
create table assignment_problems (
  assignment_id uuid not null references assignments (id),
  problem_id    uuid not null references problems (id),
  position      int  not null,
  primary key (assignment_id, problem_id),
  unique (assignment_id, position)
);
create table assignment_students (
  assignment_id uuid not null references assignments (id),
  student_id    uuid not null references students (id),
  primary key (assignment_id, student_id)
);
-- 出力したPDFそのものを残す。後で問題を直しても、送った内容を確認できる
create table assignment_pdfs (
  assignment_id uuid not null references assignments (id),
  kind          text not null check (kind in ('problems', 'solutions', 'both')),
  storage_path  text not null unique,
  created_at    timestamptz not null default now(),
  primary key (assignment_id, kind)
);

create index on units (subject_id);
create index on problems (unit_id);
create index on assignment_problems (problem_id);
create index on assignment_students (student_id);

create function is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teachers where user_id = auth.uid())
$$;

-- 問題と解答をまとめて保存する。科目と単元は、なければ作る
create function save_problem(
  p_subject text, p_unit text, p_title text, p_body text, p_solution text,
  p_difficulty smallint default null, p_id uuid default null
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_subject uuid;
  v_unit    uuid;
  v_id      uuid := p_id;
begin
  if trim(p_subject) = '' or trim(p_unit) = '' or trim(p_title) = '' then
    raise exception 'subject, unit and title are required' using errcode = 'check_violation';
  end if;
  insert into public.subjects (name) values (trim(p_subject)) on conflict (name) do nothing;
  select id into strict v_subject from public.subjects where name = trim(p_subject);
  insert into public.units (subject_id, name) values (v_subject, trim(p_unit))
    on conflict (subject_id, name) do nothing;
  select id into strict v_unit from public.units where subject_id = v_subject and name = trim(p_unit);

  if v_id is null then
    insert into public.problems (unit_id, title, body_md, difficulty)
      values (v_unit, trim(p_title), p_body, p_difficulty) returning id into v_id;
  else
    update public.problems
      set unit_id = v_unit, title = trim(p_title), body_md = p_body,
          difficulty = p_difficulty, updated_at = now()
      where id = v_id;
    if not found then
      raise exception 'problem not found' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.solutions (problem_id, body_md) values (v_id, p_solution)
    on conflict (problem_id) do update set body_md = excluded.body_md, updated_at = now();
  return v_id;
end $$;

-- 課題、問題の並び、配布先、PDFの場所を1回の処理でまとめて記録する。
-- PDFは先に保存しておき、すべて成功したときだけ履歴に残す
create function create_assignment(
  p_id uuid, p_title text, p_problem_ids uuid[], p_student_ids uuid[],
  p_pdfs jsonb, p_due_on date default null
) returns void language plpgsql set search_path = '' as $$
begin
  if coalesce(cardinality(p_problem_ids), 0) = 0
     or coalesce(cardinality(p_student_ids), 0) = 0
     or trim(p_title) = '' then
    raise exception 'title, problems and students are required' using errcode = 'check_violation';
  end if;
  insert into public.assignments (id, title, due_on) values (p_id, trim(p_title), p_due_on);
  insert into public.assignment_problems (assignment_id, problem_id, position)
    select p_id, x.id, x.n from unnest(p_problem_ids) with ordinality as x (id, n);
  insert into public.assignment_students (assignment_id, student_id)
    select p_id, x from unnest(p_student_ids) as x;
  insert into public.assignment_pdfs (assignment_id, kind, storage_path)
    select p_id, e.key, e.value from jsonb_each_text(p_pdfs) as e;
end $$;

-- どの生徒に、どの問題を、最後にいつ出したか
create view issued_problems with (security_invoker = true) as
  select s.student_id, p.problem_id, max(a.created_at) as last_issued_at, count(*)::int as times
  from public.assignments a
  join public.assignment_students s on s.assignment_id = a.id
  join public.assignment_problems p on p.assignment_id = a.id
  group by s.student_id, p.problem_id;

do $$ declare t text; begin
  -- 自由に編集できるもの
  foreach t in array array['students','subjects','units','problems','solutions'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy teacher_all on %I for all to authenticated using ((select public.is_teacher())) with check ((select public.is_teacher()))', t);
  end loop;
  -- 履歴。追加と閲覧だけで、変更と削除はできない
  foreach t in array array['assignments','assignment_problems','assignment_students','assignment_pdfs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy teacher_read on %I for select to authenticated using ((select public.is_teacher()))', t);
    execute format('create policy teacher_add on %I for insert to authenticated with check ((select public.is_teacher()))', t);
  end loop;
end $$;
alter table teachers enable row level security;
create policy read_self on teachers for select to authenticated using (user_id = (select auth.uid()));

-- ログインしていない人には、表そのものへの権限も与えない
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- ファイルの保存場所 (どちらも非公開)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('images', 'images', false, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('pdfs',   'pdfs',   false, 52428800, array['application/pdf']);

create policy teacher_read on storage.objects for select to authenticated
  using (bucket_id in ('images', 'pdfs') and (select public.is_teacher()));
create policy teacher_add on storage.objects for insert to authenticated
  with check (bucket_id in ('images', 'pdfs') and (select public.is_teacher()));
-- 履歴に載ったPDFは消せない。記録に失敗したときの後片付けだけを許す
create policy teacher_clean_up on storage.objects for delete to authenticated
  using (
    bucket_id = 'pdfs' and (select public.is_teacher())
    and not exists (select 1 from public.assignment_pdfs p where p.storage_path = name)
  );
