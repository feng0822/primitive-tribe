-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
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
