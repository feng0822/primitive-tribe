-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
alter table public.tribe_players enable row level security;
