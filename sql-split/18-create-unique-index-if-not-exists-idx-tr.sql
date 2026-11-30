-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create unique index if not exists idx_tribe_friendships_pair on public.tribe_friendships(least(code_a, code_b), greatest(code_a, code_b))
  where status = 'approved';
