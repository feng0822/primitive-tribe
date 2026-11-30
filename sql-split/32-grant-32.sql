-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
grant select, insert, update, delete on public.tribe_friend_requests to anon, authenticated;
