-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create index if not exists idx_tribe_active_attacker on public.tribe_active_raids(attacker_owner, status);
