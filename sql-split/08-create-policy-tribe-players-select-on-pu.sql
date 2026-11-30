-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
create policy tribe_players_select on public.tribe_players
  for select to anon, authenticated using (true);
