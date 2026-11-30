-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_players_delete on public.tribe_players
  for delete to anon, authenticated
  using (owner_id = public.tribe_uid());
