-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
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
