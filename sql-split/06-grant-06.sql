-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
-- 所有人可读资料（朋友圈需要按好友码查人）；只有本人能写自己的行。
grant select, insert, update, delete on public.tribe_players to anon, authenticated;
