-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create index if not exists idx_tribe_requests_to on public.tribe_friend_requests(to_owner, status);
