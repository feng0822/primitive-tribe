-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create index if not exists idx_tribe_requests_from on public.tribe_friend_requests(from_owner, status);
