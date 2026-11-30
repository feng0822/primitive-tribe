-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
grant execute on function public.tribe_uid() to anon, authenticated;
