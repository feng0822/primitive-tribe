-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_requests_update on public.tribe_friend_requests
  for update to anon, authenticated
  using (from_owner = public.tribe_uid() or to_owner = public.tribe_uid())
  with check (from_owner = public.tribe_uid() or to_owner = public.tribe_uid());
