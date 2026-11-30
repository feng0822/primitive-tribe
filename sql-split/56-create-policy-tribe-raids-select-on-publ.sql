-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_raids_select on public.tribe_raids
  for select to anon, authenticated
  using (attacker_owner = public.tribe_uid() or defender_owner = public.tribe_uid());
