-- 結果を3段階にする。solved は使わなくなったが、公開中の版が読むので残す
alter table assignment_results
  add column understanding text check (understanding in ('clear', 'partial', 'none')),
  alter column solved drop not null;
update assignment_results set understanding = case when solved then 'clear' else 'none' end;
alter table assignment_results alter column understanding set not null;

-- 解答の表紙に、枠で囲んで載せる文。null なら用意した文を使う
alter table teachers add column question_note text;
grant update (question_note) on teachers to authenticated;

-- 解説から開く、動かせる図。1つのHTMLで完結する
create table visuals (
  id         uuid        primary key default gen_random_uuid(),
  title      text        not null check (trim(title) <> ''),
  html       text        not null check (char_length(html) between 1 and 1000000),
  published  boolean     not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table visuals enable row level security;
create policy teacher_all on visuals for all to authenticated
  using ((select public.is_teacher())) with check ((select public.is_teacher()));
revoke all on visuals from anon;
grant select, insert, update, delete on visuals to authenticated, service_role;

-- 生徒はログインしないので、公開中の図だけを、番号を知っている人に1つずつ返す
create function published_visual(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select html from public.visuals where id = p_id and published
$$;
revoke execute on function published_visual from public;
grant execute on function published_visual to anon, authenticated, service_role;
