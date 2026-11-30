-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
drop policy if exists tribe_friendships_insert on public.tribe_friendships;
