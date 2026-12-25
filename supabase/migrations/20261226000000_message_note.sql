-- 生徒へ送るメッセージの終わりに、先生ごとに添える文
alter table teachers
  add column message_note text not null default '' check (char_length(message_note) <= 4000);
grant update (message_note) on teachers to authenticated;
