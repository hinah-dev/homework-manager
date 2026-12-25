-- 出した問題を、生徒が解けたかどうか。行がなければ未入力
create table assignment_results (
  assignment_id uuid        not null,
  student_id    uuid        not null,
  problem_id    uuid        not null,
  solved        boolean     not null,
  updated_at    timestamptz not null default now(),
  primary key (assignment_id, student_id, problem_id),
  -- その宿題で出していない生徒や問題には、結果を付けられない。
  -- assignments へ直接の外部キーを足すと、PostgRESTが宿題と生徒の結び付きを1つに決められず、今の読み込みが失敗する
  foreign key (assignment_id, student_id) references assignment_students (assignment_id, student_id),
  foreign key (assignment_id, problem_id) references assignment_problems (assignment_id, problem_id)
);
create index on assignment_results (assignment_id, problem_id);

alter table assignment_results enable row level security;
create policy teacher_all on assignment_results for all to authenticated
  using ((select public.is_teacher())) with check ((select public.is_teacher()));
revoke all on assignment_results from anon;
grant select, insert, update, delete on assignment_results to authenticated, service_role;
