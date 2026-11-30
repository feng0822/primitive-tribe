-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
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
