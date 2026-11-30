-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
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
