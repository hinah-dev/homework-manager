-- 生徒のコース。編入 (transfer) か定期試験 (exam)。決めていなければ空
alter table students add column course text check (course in ('transfer', 'exam'));
