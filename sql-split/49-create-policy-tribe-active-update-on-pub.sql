-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_active_update on public.tribe_active_raids
  for update to anon, authenticated
  using (attacker_owner = public.tribe_uid())
  with check (attacker_owner = public.tribe_uid());
