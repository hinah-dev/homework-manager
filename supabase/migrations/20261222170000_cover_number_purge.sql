-- PDFの表紙に載せる、教師の本名と注意事項。注意事項が空なら、アプリが用意した文を使う
alter table teachers
  add column full_name       text not null default '',
  add column problem_notes   text,
  add column solution_notes  text,
  add column contact_note    text;
-- 自分の表紙の設定だけを変えられる。user_id は変えられない
revoke update on teachers from authenticated;
grant update (full_name, problem_notes, solution_notes, contact_note) on teachers to authenticated;
create policy update_self on teachers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 問題の通し番号。これまでの問題には、作った順に付ける
alter table problems add column number int;
update problems p set number = x.n
  from (select id, row_number() over (order by created_at, id) as n from problems) as x
  where x.id = p.id;
alter table problems alter column number set not null;
alter table problems alter column number add generated always as identity;
alter table problems add unique (number);
select setval(pg_get_serial_sequence('public.problems', 'number'), max(number))
  from problems having max(number) is not null;

-- ゴミ箱から完全に消した日時。出題の記録が参照している問題だけが、題名と番号を残してこの状態になる
alter table problems add column purged_at timestamptz;

create function purge_problems(p_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
begin
  update public.solutions s set body_md = '', updated_at = now()
    from public.problems p
    where p.id = s.problem_id and p.id = any (p_ids)
      and p.archived_at is not null and p.purged_at is null
      and exists (select 1 from public.assignment_problems a where a.problem_id = p.id);
  update public.problems p set body_md = '', tags = '{}', purged_at = now()
    where p.id = any (p_ids) and p.archived_at is not null and p.purged_at is null
      and exists (select 1 from public.assignment_problems a where a.problem_id = p.id);
  delete from public.problems p
    where p.id = any (p_ids) and p.archived_at is not null and p.purged_at is null;
end $$;
revoke execute on function purge_problems from public, anon;
grant execute on function purge_problems to authenticated, service_role;
