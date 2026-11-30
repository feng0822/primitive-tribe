-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_active_insert on public.tribe_active_raids
  for insert to anon, authenticated
  with check (attacker_owner = public.tribe_uid());
