-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create index if not exists idx_tribe_raids_attacker on public.tribe_raids(attacker_owner, id desc);
