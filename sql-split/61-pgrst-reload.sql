-- 逐条执行；CloudBase 每次只粘贴本文件这一条 SQL。
-- 5) 刷新 PostgREST 的 schema cache（部分环境需要；不成功也不影响）。
notify pgrst, 'reload schema';
