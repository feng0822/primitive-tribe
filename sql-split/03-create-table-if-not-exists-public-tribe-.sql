-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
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
