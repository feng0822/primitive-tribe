-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
grant select, insert, delete on public.tribe_friendships to anon, authenticated;
