-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_players_insert on public.tribe_players
  for insert to anon, authenticated
  with check (owner_id = public.tribe_uid());
