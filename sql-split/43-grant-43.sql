-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
grant select, insert, update on public.tribe_active_raids to anon, authenticated;
