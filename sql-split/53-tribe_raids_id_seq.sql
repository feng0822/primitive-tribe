-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
grant usage, select on sequence public.tribe_raids_id_seq to anon, authenticated;
