-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create unique index if not exists idx_tribe_requests_pair_pending on public.tribe_friend_requests(least(from_code, to_code), greatest(from_code, to_code))
  where status = 'pending';
