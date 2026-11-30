-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create index if not exists idx_tribe_friendships_a on public.tribe_friendships(code_a, status);
