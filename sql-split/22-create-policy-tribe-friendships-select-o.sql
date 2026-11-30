-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_friendships_select on public.tribe_friendships
  for select to anon, authenticated
  using (owner_a = public.tribe_uid() or owner_b = public.tribe_uid());
