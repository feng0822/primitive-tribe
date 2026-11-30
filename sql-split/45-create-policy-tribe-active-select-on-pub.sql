-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_active_select on public.tribe_active_raids
  for select to anon, authenticated
  using (attacker_owner = public.tribe_uid() or defender_owner = public.tribe_uid());
