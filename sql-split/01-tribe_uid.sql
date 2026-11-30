-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
-- 原始人部落 · CloudBase PostgreSQL 初始化脚本
-- 环境：cultural-sparrow-d5ey9ed15916270（PG 模式）
-- 用法：CloudBase 控制台 → 数据库 → SQL 编辑器 → 粘贴本文件全部内容 → 执行。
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
