-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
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
