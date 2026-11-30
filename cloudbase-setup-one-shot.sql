-- 原始人部落 · CloudBase 一键初始化 SQL
-- 用法：把本文件整段复制到 CloudBase SQL 窗口执行；整个 DO 代码块算一条语句。
-- 若这条仍被入口拒绝，再使用 cloudbase-sql-split.zip 里的编号文件逐条执行。

DO LANGUAGE plpgsql $do$
BEGIN
  -- 01
  EXECUTE $stmt$
create or replace function public.tribe_uid()
returns text
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
    ''
  );
$$
  $stmt$;
  -- 02
  EXECUTE $stmt$
grant execute on function public.tribe_uid() to anon, authenticated
  $stmt$;
  -- 03
  EXECUTE $stmt$
create table if not exists public.tribe_players (
  code varchar(8) primary key,
  owner_id text not null unique default public.tribe_uid(),
  name varchar(24) not null default '酋长',
  avatar text not null default '',
  village_level integer not null default 1,
  warehouse integer not null default 1,
  population integer not null default 5,
  elites integer not null default 0,
  defense integer not null default 5,
  resources jsonb not null default '{"wood":80,"stone":70,"meat":90,"egg":90}'::jsonb,
  collectibles jsonb not null default '{}'::jsonb,
  friends jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tribe_players_code_format check (code ~ '^[A-Z0-9]{6,8}$'),
  constraint tribe_players_name_len check (char_length(name) between 1 and 24),
  constraint tribe_players_resources_object check (jsonb_typeof(resources) = 'object'),
  constraint tribe_players_friends_array check (jsonb_typeof(friends) = 'array')
)
  $stmt$;
  -- 04
  EXECUTE $stmt$
create index if not exists idx_tribe_players_owner on public.tribe_players(owner_id)
  $stmt$;
  -- 05
  EXECUTE $stmt$
alter table public.tribe_players enable row level security
  $stmt$;
  -- 06
  EXECUTE $stmt$
grant select, insert, update, delete on public.tribe_players to anon, authenticated
  $stmt$;
  -- 07
  EXECUTE $stmt$
drop policy if exists tribe_players_select on public.tribe_players
  $stmt$;
  -- 08
  EXECUTE $stmt$
create policy tribe_players_select on public.tribe_players
  for select to anon, authenticated using (true)
  $stmt$;
  -- 09
  EXECUTE $stmt$
drop policy if exists tribe_players_insert on public.tribe_players
  $stmt$;
  -- 10
  EXECUTE $stmt$
create policy tribe_players_insert on public.tribe_players
  for insert to anon, authenticated
  with check (owner_id = public.tribe_uid())
  $stmt$;
  -- 11
  EXECUTE $stmt$
drop policy if exists tribe_players_update on public.tribe_players
  $stmt$;
  -- 12
  EXECUTE $stmt$
create policy tribe_players_update on public.tribe_players
  for update to anon, authenticated
  using (owner_id = public.tribe_uid())
  with check (owner_id = public.tribe_uid())
  $stmt$;
  -- 13
  EXECUTE $stmt$
drop policy if exists tribe_players_delete on public.tribe_players
  $stmt$;
  -- 14
  EXECUTE $stmt$
create policy tribe_players_delete on public.tribe_players
  for delete to anon, authenticated
  using (owner_id = public.tribe_uid())
  $stmt$;
  -- 15
  EXECUTE $stmt$
create table if not exists public.tribe_friendships (
  id bigserial primary key,
  code_a varchar(8) not null,
  code_b varchar(8) not null,
  owner_a text not null,
  owner_b text not null,
  name_a varchar(24) not null default '',
  name_b varchar(24) not null default '',
  status text not null default 'approved',
  created_at timestamptz not null default now(),
  constraint tribe_friendships_pair_check check (code_a <> code_b),
  constraint tribe_friendships_status_check check (status in ('approved','removed'))
)
  $stmt$;
  -- 16
  EXECUTE $stmt$
create index if not exists idx_tribe_friendships_a on public.tribe_friendships(code_a, status)
  $stmt$;
  -- 17
  EXECUTE $stmt$
create index if not exists idx_tribe_friendships_b on public.tribe_friendships(code_b, status)
  $stmt$;
  -- 18
  EXECUTE $stmt$
create unique index if not exists idx_tribe_friendships_pair on public.tribe_friendships(least(code_a, code_b), greatest(code_a, code_b))
  where status = 'approved'
  $stmt$;
  -- 19
  EXECUTE $stmt$
grant usage, select on sequence public.tribe_friendships_id_seq to anon, authenticated
  $stmt$;
  -- 20
  EXECUTE $stmt$
grant select, insert, delete on public.tribe_friendships to anon, authenticated
  $stmt$;
  -- 21
  EXECUTE $stmt$
drop policy if exists tribe_friendships_select on public.tribe_friendships
  $stmt$;
  -- 22
  EXECUTE $stmt$
create policy tribe_friendships_select on public.tribe_friendships
  for select to anon, authenticated
  using (owner_a = public.tribe_uid() or owner_b = public.tribe_uid())
  $stmt$;
  -- 23
  EXECUTE $stmt$
drop policy if exists tribe_friendships_insert on public.tribe_friendships
  $stmt$;
  -- 24
  EXECUTE $stmt$
create policy tribe_friendships_insert on public.tribe_friendships
  for insert to anon, authenticated
  with check (owner_a = public.tribe_uid() or owner_b = public.tribe_uid())
  $stmt$;
  -- 25
  EXECUTE $stmt$
drop policy if exists tribe_friendships_delete on public.tribe_friendships
  $stmt$;
  -- 26
  EXECUTE $stmt$
create policy tribe_friendships_delete on public.tribe_friendships
  for delete to anon, authenticated
  using (owner_a = public.tribe_uid() or owner_b = public.tribe_uid())
  $stmt$;
  -- 27
  EXECUTE $stmt$
create table if not exists public.tribe_friend_requests (
  id bigserial primary key,
  from_code varchar(8) not null,
  from_owner text not null,
  from_name varchar(24) not null default '',
  to_code varchar(8) not null,
  to_owner text not null,
  to_name varchar(24) not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tribe_friend_requests_pair_check check (from_code <> to_code),
  constraint tribe_friend_requests_status_check check (status in ('pending','approved','rejected','canceled'))
)
  $stmt$;
  -- 28
  EXECUTE $stmt$
create index if not exists idx_tribe_requests_from on public.tribe_friend_requests(from_owner, status)
  $stmt$;
  -- 29
  EXECUTE $stmt$
create index if not exists idx_tribe_requests_to on public.tribe_friend_requests(to_owner, status)
  $stmt$;
  -- 30
  EXECUTE $stmt$
create unique index if not exists idx_tribe_requests_pair_pending on public.tribe_friend_requests(least(from_code, to_code), greatest(from_code, to_code))
  where status = 'pending'
  $stmt$;
  -- 31
  EXECUTE $stmt$
grant usage, select on sequence public.tribe_friend_requests_id_seq to anon, authenticated
  $stmt$;
  -- 32
  EXECUTE $stmt$
grant select, insert, update, delete on public.tribe_friend_requests to anon, authenticated
  $stmt$;
  -- 33
  EXECUTE $stmt$
drop policy if exists tribe_requests_select on public.tribe_friend_requests
  $stmt$;
  -- 34
  EXECUTE $stmt$
create policy tribe_requests_select on public.tribe_friend_requests
  for select to anon, authenticated
  using (from_owner = public.tribe_uid() or to_owner = public.tribe_uid())
  $stmt$;
  -- 35
  EXECUTE $stmt$
drop policy if exists tribe_requests_insert on public.tribe_friend_requests
  $stmt$;
  -- 36
  EXECUTE $stmt$
create policy tribe_requests_insert on public.tribe_friend_requests
  for insert to anon, authenticated
  with check (from_owner = public.tribe_uid())
  $stmt$;
  -- 37
  EXECUTE $stmt$
drop policy if exists tribe_requests_update on public.tribe_friend_requests
  $stmt$;
  -- 38
  EXECUTE $stmt$
create policy tribe_requests_update on public.tribe_friend_requests
  for update to anon, authenticated
  using (from_owner = public.tribe_uid() or to_owner = public.tribe_uid())
  with check (from_owner = public.tribe_uid() or to_owner = public.tribe_uid())
  $stmt$;
  -- 39
  EXECUTE $stmt$
create table if not exists public.tribe_active_raids (
  id bigserial primary key,
  attacker_owner text not null,
  attacker_code varchar(8) not null,
  attacker_name varchar(24) not null default '好友',
  defender_owner text not null,
  defender_code varchar(8) not null,
  defender_name varchar(24) not null default '好友',
  resource varchar(8) not null,
  workers integer not null default 1 check (workers >= 1),
  expected_amount integer not null default 0 check (expected_amount >= 0),
  status text not null default 'active',
  started_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 seconds',
  constraint tribe_active_raids_resource check (resource in ('wood','stone','meat','egg')),
  constraint tribe_active_raids_status check (status in ('active','closed','expired'))
)
  $stmt$;
  -- 40
  EXECUTE $stmt$
create index if not exists idx_tribe_active_defender on public.tribe_active_raids(defender_owner, status, expires_at)
  $stmt$;
  -- 41
  EXECUTE $stmt$
create index if not exists idx_tribe_active_attacker on public.tribe_active_raids(attacker_owner, status)
  $stmt$;
  -- 42
  EXECUTE $stmt$
grant usage, select on sequence public.tribe_active_raids_id_seq to anon, authenticated
  $stmt$;
  -- 43
  EXECUTE $stmt$
grant select, insert, update on public.tribe_active_raids to anon, authenticated
  $stmt$;
  -- 44
  EXECUTE $stmt$
drop policy if exists tribe_active_select on public.tribe_active_raids
  $stmt$;
  -- 45
  EXECUTE $stmt$
create policy tribe_active_select on public.tribe_active_raids
  for select to anon, authenticated
  using (attacker_owner = public.tribe_uid() or defender_owner = public.tribe_uid())
  $stmt$;
  -- 46
  EXECUTE $stmt$
drop policy if exists tribe_active_insert on public.tribe_active_raids
  $stmt$;
  -- 47
  EXECUTE $stmt$
create policy tribe_active_insert on public.tribe_active_raids
  for insert to anon, authenticated
  with check (attacker_owner = public.tribe_uid())
  $stmt$;
  -- 48
  EXECUTE $stmt$
drop policy if exists tribe_active_update on public.tribe_active_raids
  $stmt$;
  -- 49
  EXECUTE $stmt$
create policy tribe_active_update on public.tribe_active_raids
  for update to anon, authenticated
  using (attacker_owner = public.tribe_uid())
  with check (attacker_owner = public.tribe_uid())
  $stmt$;
  -- 50
  EXECUTE $stmt$
create table if not exists public.tribe_raids (
  id bigserial primary key,
  attacker_owner text not null,
  attacker_code varchar(8) not null,
  attacker_name varchar(24) not null default '好友',
  defender_owner text not null,
  defender_code varchar(8) not null,
  defender_name varchar(24) not null default '好友',
  resource varchar(8) not null,
  amount integer not null default 0 check (amount >= 0),
  win boolean not null default false,
  attacker_remaining integer,
  defender_remaining integer,
  created_at timestamptz not null default now(),
  constraint tribe_raids_resource check (resource in ('wood','stone','meat','egg'))
)
  $stmt$;
  -- 51
  EXECUTE $stmt$
create index if not exists idx_tribe_raids_defender on public.tribe_raids(defender_owner, id desc)
  $stmt$;
  -- 52
  EXECUTE $stmt$
create index if not exists idx_tribe_raids_attacker on public.tribe_raids(attacker_owner, id desc)
  $stmt$;
  -- 53
  EXECUTE $stmt$
grant usage, select on sequence public.tribe_raids_id_seq to anon, authenticated
  $stmt$;
  -- 54
  EXECUTE $stmt$
grant select, insert on public.tribe_raids to anon, authenticated
  $stmt$;
  -- 55
  EXECUTE $stmt$
drop policy if exists tribe_raids_select on public.tribe_raids
  $stmt$;
  -- 56
  EXECUTE $stmt$
create policy tribe_raids_select on public.tribe_raids
  for select to anon, authenticated
  using (attacker_owner = public.tribe_uid() or defender_owner = public.tribe_uid())
  $stmt$;
  -- 57
  EXECUTE $stmt$
drop policy if exists tribe_raids_insert on public.tribe_raids
  $stmt$;
  -- 58
  EXECUTE $stmt$
create policy tribe_raids_insert on public.tribe_raids
  for insert to anon, authenticated
  with check (attacker_owner = public.tribe_uid())
  $stmt$;
  -- 59
  EXECUTE $stmt$
create or replace function public.tribe_async_raid(
  p_defender_code text,
  p_resource text,
  p_workers integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid text := public.tribe_uid();
  v_attacker public.tribe_players%rowtype;
  v_defender public.tribe_players%rowtype;
  v_stock_a integer;
  v_stock_d integer;
  v_room integer;
  v_chance numeric;
  v_win boolean;
  v_loot integer := 0;
  v_wanted integer := 0;
  v_att_after integer;
  v_def_after integer;
  v_code text := upper(trim(coalesce(p_defender_code, '')));
begin
  if v_uid = '' then
    raise exception 'NOT_SIGNED_IN';
  end if;
  select * into v_attacker from public.tribe_players where owner_id = v_uid;
  if not found then
    raise exception 'PROFILE_MISSING';
  end if;
  select * into v_defender from public.tribe_players where code = v_code;
  if not found then
    raise exception 'FRIEND_NOT_FOUND';
  end if;
  if v_defender.code = v_attacker.code then
    raise exception 'SELF_RAID';
  end if;
  if not exists (
    select 1 from public.tribe_friendships f
    where f.status = 'approved'
      and ((f.code_a = v_attacker.code and f.code_b = v_defender.code)
        or (f.code_a = v_defender.code and f.code_b = v_attacker.code))
  ) then
    raise exception 'NOT_FRIEND';
  end if;
  if p_resource not in ('wood','stone','meat','egg') then
    raise exception 'BAD_RESOURCE';
  end if;
  if p_workers is null or p_workers < 1 or p_workers > 1000 then
    raise exception 'BAD_WORKERS';
  end if;
  if exists (
    select 1 from public.tribe_raids
    where attacker_owner = v_uid
      and defender_code = v_defender.code
      and created_at > now() - interval '45 seconds'
  ) then
    raise exception 'RAID_COOLDOWN';
  end if;
  v_stock_a := greatest(0, coalesce((v_attacker.resources ->> p_resource)::integer, 0));
  v_stock_d := greatest(0, coalesce((v_defender.resources ->> p_resource)::integer, 0));
  v_room := greatest(0,
    (1200 + (greatest(1, least(50, v_attacker.warehouse)) - 1) * 500) - v_stock_a
  );
  v_chance := least(0.93, greatest(0.18,
    0.24 + 0.64 * p_workers::numeric / (p_workers + greatest(1, v_defender.defense) * 1.15)
  ));
  v_win := random() < v_chance;
  if v_win and v_stock_d > 0 and v_room > 0 then
    v_wanted := least(v_stock_d, greatest(8, p_workers * 11 + greatest(1, v_defender.village_level) * 4));
    v_loot := least(v_wanted, v_room);
  end if;
  if v_loot > 0 then
    update public.tribe_players
      set resources = jsonb_set(resources, array[p_resource], to_jsonb(v_stock_d - v_loot)),
          updated_at = now()
      where code = v_defender.code;
    update public.tribe_players
      set resources = jsonb_set(resources, array[p_resource], to_jsonb(v_stock_a + v_loot)),
          updated_at = now()
      where code = v_attacker.code;
    select greatest(0, coalesce((resources ->> p_resource)::integer, 0))
      into v_def_after from public.tribe_players where code = v_defender.code;
    select greatest(0, coalesce((resources ->> p_resource)::integer, 0))
      into v_att_after from public.tribe_players where code = v_attacker.code;
  else
    v_def_after := v_stock_d;
    v_att_after := v_stock_a;
  end if;
  insert into public.tribe_raids (
    attacker_owner, attacker_code, attacker_name,
    defender_owner, defender_code, defender_name,
    resource, amount, win, attacker_remaining, defender_remaining
  ) values (
    v_uid, v_attacker.code, v_attacker.name,
    v_defender.owner_id, v_defender.code, v_defender.name,
    p_resource, v_loot, v_win, v_att_after, v_def_after
  );
  return jsonb_build_object(
    'win', v_win,
    'loot', v_loot,
    'chance', round(v_chance, 3),
    'attacker_remaining', v_att_after,
    'defender_remaining', v_def_after,
    'defender_name', v_defender.name,
    'defender_code', v_defender.code,
    'workers', p_workers,
    'enemyWorkers', greatest(1, v_defender.defense)
  );
end;
$$
  $stmt$;
  -- 60
  EXECUTE $stmt$
grant execute on function public.tribe_async_raid(text, text, integer) to anon, authenticated
  $stmt$;
  -- 61
  EXECUTE $stmt$
notify pgrst, 'reload schema'
  $stmt$;
END
$do$;
