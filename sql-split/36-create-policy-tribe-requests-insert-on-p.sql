-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_requests_insert on public.tribe_friend_requests
  for insert to anon, authenticated
  with check (from_owner = public.tribe_uid());
