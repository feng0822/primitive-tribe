-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create index if not exists idx_tribe_active_defender on public.tribe_active_raids(defender_owner, status, expires_at);
