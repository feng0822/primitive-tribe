-- 原始人部落 · CloudBase PostgreSQL 初始化脚本
-- 环境：cultural-sparrow-d5ey9ed15916270（PG 模式）
-- 用法：CloudBase 若提示 syntax error at or near "+"，请使用同目录 sql-split/ 下的编号 SQL，逐条执行。
-- 本文件适合支持多语句的 DMC SQL 窗口；不支持多语句的入口必须逐条执行，不要整段粘贴。
-- 只创建联机所需的玩家、双向好友、好友申请、进行中抢夺、抢夺日志表和服务端结算函数，不会删除已有数据。

-- 1) 当前登录用户的 UID（匿名登录也会写入 JWT 的 sub）
create or replace function public.tribe_uid()
returns text
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
    ''
  );
$$;

grant execute on function public.tribe_uid() to anon, authenticated;

-- 2) 玩家资料表。owner_id 由 JWT 自动填入，客户端不能伪造。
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
);

create index if not exists idx_tribe_players_owner on public.tribe_players(owner_id);
alter table public.tribe_players enable row level security;

-- 所有人可读资料（朋友圈需要按好友码查人）；只有本人能写自己的行。
grant select, insert, update, delete on public.tribe_players to anon, authenticated;

drop policy if exists tribe_players_select on public.tribe_players;
create policy tribe_players_select on public.tribe_players
  for select to anon, authenticated using (true);

drop policy if exists tribe_players_insert on public.tribe_players;
create policy tribe_players_insert on public.tribe_players
  for insert to anon, authenticated
  with check (owner_id = public.tribe_uid());

drop policy if exists tribe_players_update on public.tribe_players;
create policy tribe_players_update on public.tribe_players
  for update to anon, authenticated
  using (owner_id = public.tribe_uid())
  with check (owner_id = public.tribe_uid());

drop policy if exists tribe_players_delete on public.tribe_players;
create policy tribe_players_delete on public.tribe_players
  for delete to anon, authenticated
  using (owner_id = public.tribe_uid());

-- 2) 双向好友关系。审批通过后双方都会进入这张关系表；客户端不能伪造对方关系。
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
);

create index if not exists idx_tribe_friendships_a on public.tribe_friendships(code_a, status);
create index if not exists idx_tribe_friendships_b on public.tribe_friendships(code_b, status);
create unique index if not exists idx_tribe_friendships_pair on public.tribe_friendships(least(code_a, code_b), greatest(code_a, code_b))
  where status = 'approved';
grant usage, select on sequence public.tribe_friendships_id_seq to anon, authenticated;
grant select, insert, delete on public.tribe_friendships to anon, authenticated;

drop policy if exists tribe_friendships_select on public.tribe_friendships;
create policy tribe_friendships_select on public.tribe_friendships
  for select to anon, authenticated
  using (owner_a = public.tribe_uid() or owner_b = public.tribe_uid());

drop policy if exists tribe_friendships_insert on public.tribe_friendships;
create policy tribe_friendships_insert on public.tribe_friendships
  for insert to anon, authenticated
  with check (owner_a = public.tribe_uid() or owner_b = public.tribe_uid());

drop policy if exists tribe_friendships_delete on public.tribe_friendships;
create policy tribe_friendships_delete on public.tribe_friendships
  for delete to anon, authenticated
  using (owner_a = public.tribe_uid() or owner_b = public.tribe_uid());

-- 3) 好友申请：发起人写入，接收人审批；pending 期间双方都不展示资源仓库。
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
);

create index if not exists idx_tribe_requests_from on public.tribe_friend_requests(from_owner, status);
create index if not exists idx_tribe_requests_to on public.tribe_friend_requests(to_owner, status);
create unique index if not exists idx_tribe_requests_pair_pending on public.tribe_friend_requests(least(from_code, to_code), greatest(from_code, to_code))
  where status = 'pending';
grant usage, select on sequence public.tribe_friend_requests_id_seq to anon, authenticated;
grant select, insert, update, delete on public.tribe_friend_requests to anon, authenticated;

drop policy if exists tribe_requests_select on public.tribe_friend_requests;
create policy tribe_requests_select on public.tribe_friend_requests
  for select to anon, authenticated
  using (from_owner = public.tribe_uid() or to_owner = public.tribe_uid());

drop policy if exists tribe_requests_insert on public.tribe_friend_requests;
create policy tribe_requests_insert on public.tribe_friend_requests
  for insert to anon, authenticated
  with check (from_owner = public.tribe_uid());

drop policy if exists tribe_requests_update on public.tribe_friend_requests;
create policy tribe_requests_update on public.tribe_friend_requests
  for update to anon, authenticated
  using (from_owner = public.tribe_uid() or to_owner = public.tribe_uid())
  with check (from_owner = public.tribe_uid() or to_owner = public.tribe_uid());

-- 4) 进行中的好友抢夺：攻击方先写入，防守方轮询到后看到资源被向上拉；结算后关闭。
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
);

create index if not exists idx_tribe_active_defender on public.tribe_active_raids(defender_owner, status, expires_at);
create index if not exists idx_tribe_active_attacker on public.tribe_active_raids(attacker_owner, status);
grant usage, select on sequence public.tribe_active_raids_id_seq to anon, authenticated;
grant select, insert, update on public.tribe_active_raids to anon, authenticated;

drop policy if exists tribe_active_select on public.tribe_active_raids;
create policy tribe_active_select on public.tribe_active_raids
  for select to anon, authenticated
  using (attacker_owner = public.tribe_uid() or defender_owner = public.tribe_uid());

drop policy if exists tribe_active_insert on public.tribe_active_raids;
create policy tribe_active_insert on public.tribe_active_raids
  for insert to anon, authenticated
  with check (attacker_owner = public.tribe_uid());

drop policy if exists tribe_active_update on public.tribe_active_raids;
create policy tribe_active_update on public.tribe_active_raids
  for update to anon, authenticated
  using (attacker_owner = public.tribe_uid())
  with check (attacker_owner = public.tribe_uid());

-- 5) 异步抢夺日志。攻击方插入；双方可读；实际扣减由下面的函数原子完成。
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
);

create index if not exists idx_tribe_raids_defender on public.tribe_raids(defender_owner, id desc);
create index if not exists idx_tribe_raids_attacker on public.tribe_raids(attacker_owner, id desc);
grant usage, select on sequence public.tribe_raids_id_seq to anon, authenticated;
grant select, insert on public.tribe_raids to anon, authenticated;

drop policy if exists tribe_raids_select on public.tribe_raids;
create policy tribe_raids_select on public.tribe_raids
  for select to anon, authenticated
  using (attacker_owner = public.tribe_uid() or defender_owner = public.tribe_uid());

drop policy if exists tribe_raids_insert on public.tribe_raids;
create policy tribe_raids_insert on public.tribe_raids
  for insert to anon, authenticated
  with check (attacker_owner = public.tribe_uid());

-- 4) 原子异步抢夺：服务端判定胜负、扣防守方资源、加攻击方资源、写日志。
-- 说明：客户端只提交“打谁、抢什么、派几人”，不能提交胜负或战利品数量。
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
$$;

grant execute on function public.tribe_async_raid(text, text, integer) to anon, authenticated;

-- 5) 刷新 PostgREST 的 schema cache（部分环境需要；不成功也不影响）。
notify pgrst, 'reload schema';

-- ===== v2 服务端权威结算（追加于 2026-12-08） =====
-- v2 前置：移除旧三参签名，避免与四参 v2 重载共存造成调用歧义。
drop function if exists public.tribe_async_raid(text, text, integer);
-- v2：战报表补充服务端防守奖励与连守计数，供防守方客户端只读展示。
alter table public.tribe_raids
  add column if not exists defense_bonus integer not null default 0,
  add column if not exists defender_streak integer not null default 0;
-- v2：活跃抢夺行承载服务端终局（胜负/战利/防守奖励/连守），防守方只读展示。
alter table public.tribe_active_raids
  add column if not exists settled_win boolean,
  add column if not exists settled_loot integer,
  add column if not exists defense_bonus integer,
  add column if not exists defender_streak integer;
-- v2：连守计数与守家称号改由服务端累计落库，客户端不再自算。
alter table public.tribe_players
  add column if not exists defense_streak integer not null default 0,
  add column if not exists guard_titles integer not null default 0;
-- v2 服务端权威结算：
--   1) 派兵数按攻击方服务端人口钳制（客户端不能虚报兵力）；
--   2) 守备值由服务端按防守方人口/精锐/房屋重算（不再信任客户端上传的 defense）；
--   3) 防守成功奖励、连守计数、守家称号由服务端发放并落库；
--   4) 结算结果回写 tribe_active_raids（p_active_id），防守方客户端只读取展示；
--   5) 双方资源增减仍在同一事务内完成，客户端不再本地加减。
create or replace function public.tribe_async_raid(
  p_defender_code text,
  p_resource text,
  p_workers integer,
  p_active_id integer default null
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
  v_room_a integer;
  v_room_d integer;
  v_workers integer;
  v_defense integer;
  v_chance numeric;
  v_win boolean;
  v_defended boolean;
  v_loot integer := 0;
  v_wanted integer := 0;
  v_bonus integer := 0;
  v_streak integer := 0;
  v_titles integer := 0;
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

  -- 服务端权威输入：兵力钳制到攻击方人口；守备按防守方村庄重算。
  v_workers := least(p_workers, greatest(1, coalesce(v_attacker.population, 0)));
  v_defense := greatest(3, least(160, round(
    4 + sqrt(greatest(0, coalesce(v_defender.population, 0))) * 2.2
      + greatest(0, coalesce(v_defender.elites, 0)) * 4
      + greatest(1, coalesce(v_defender.village_level, 1)) * 1.2
  )));

  v_stock_a := greatest(0, coalesce((v_attacker.resources ->> p_resource)::integer, 0));
  v_stock_d := greatest(0, coalesce((v_defender.resources ->> p_resource)::integer, 0));
  v_room_a := greatest(0,
    (1200 + (greatest(1, least(50, v_attacker.warehouse)) - 1) * 500) - v_stock_a
  );
  v_room_d := greatest(0,
    (1200 + (greatest(1, least(50, v_defender.warehouse)) - 1) * 500) - v_stock_d
  );

  v_chance := least(0.93, greatest(0.18,
    0.24 + 0.64 * v_workers::numeric / (v_workers + v_defense * 1.15)
  ));
  v_win := random() < v_chance;
  v_wanted := least(v_stock_d, greatest(8, v_workers * 11 + greatest(1, v_defender.village_level) * 4));

  if v_win and v_stock_d > 0 and v_room_a > 0 then
    v_loot := least(v_wanted, v_room_a);
  end if;
  v_defended := (not v_win) or (v_loot = 0);

  if v_loot > 0 then
    update public.tribe_players
      set resources = jsonb_set(resources, array[p_resource], to_jsonb(v_stock_d - v_loot)),
          updated_at = now()
      where code = v_defender.code;

    update public.tribe_players
      set resources = jsonb_set(resources, array[p_resource], to_jsonb(v_stock_a + v_loot)),
          updated_at = now()
      where code = v_attacker.code;
  end if;

  -- 防守成功：服务端发放奖励并累计连守/称号（防守方客户端不再自算）。
  if v_defended then
    v_bonus := least(greatest(2, round(v_wanted * 0.25)), v_room_d);
    v_streak := greatest(0, coalesce(v_defender.defense_streak, 0)) + 1;
    v_titles := greatest(0, coalesce(v_defender.guard_titles, 0));
    if v_streak % 3 = 0 then
      v_titles := v_titles + 1;
    end if;
    update public.tribe_players
      set resources = jsonb_set(resources, array[p_resource], to_jsonb(v_stock_d + v_bonus)),
          defense_streak = v_streak,
          guard_titles = v_titles,
          updated_at = now()
      where code = v_defender.code;
  else
    v_streak := 0;
    v_titles := greatest(0, coalesce(v_defender.guard_titles, 0));
    update public.tribe_players
      set defense_streak = 0, updated_at = now()
      where code = v_defender.code;
  end if;

  select greatest(0, coalesce((resources ->> p_resource)::integer, 0))
    into v_def_after from public.tribe_players where code = v_defender.code;
  select greatest(0, coalesce((resources ->> p_resource)::integer, 0))
    into v_att_after from public.tribe_players where code = v_attacker.code;

  insert into public.tribe_raids (
    attacker_owner, attacker_code, attacker_name,
    defender_owner, defender_code, defender_name,
    resource, amount, win, attacker_remaining, defender_remaining,
    defense_bonus, defender_streak
  ) values (
    v_uid, v_attacker.code, v_attacker.name,
    v_defender.owner_id, v_defender.code, v_defender.name,
    p_resource, v_loot, v_win, v_att_after, v_def_after,
    v_bonus, v_streak
  );

  -- 回写活跃抢夺行：防守方客户端拉到的就是服务端终局，不再本地推演胜负。
  if p_active_id is not null then
    update public.tribe_active_raids
      set status = 'settled',
          settled_win = v_win,
          settled_loot = v_loot,
          defense_bonus = v_bonus,
          defender_streak = v_streak
      where id = p_active_id and attacker_owner = v_uid;
  end if;

  return jsonb_build_object(
    'win', v_win,
    'loot', v_loot,
    'chance', round(v_chance, 3),
    'attacker_remaining', v_att_after,
    'defender_remaining', v_def_after,
    'defender_name', v_defender.name,
    'defender_code', v_defender.code,
    'workers', v_workers,
    'enemyWorkers', v_defense,
    'defended', v_defended,
    'defense_bonus', v_bonus,
    'defender_streak', v_streak,
    'guard_titles', v_titles
  );
end;
$$;
grant execute on function public.tribe_async_raid(text, text, integer, integer) to anon, authenticated;
