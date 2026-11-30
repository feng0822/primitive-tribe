# CloudBase SQL 逐条执行说明

## 报错原因

CloudBase 的 SQL 执行入口按“单条 SQL”处理；如果把整段 `cloudbase-setup.sql` 一次性粘贴，函数体内的分号可能被误截断，后续表达式解析到 `+` 时就会报：

`ERROR: syntax error at or near "+" (SQLSTATE 42601)`

## 推荐：先试一键脚本

优先使用同目录上级的 `cloudbase-setup-one-shot.sql`：整段复制到 SQL 窗口执行，整个 `DO` 代码块算一条语句。

如果一键脚本仍被入口拒绝，再用下面的逐条拆分包兜底。

## 逐条执行方法

1. 解压 `cloudbase-sql-split.zip`。
2. 进入 `sql-split` 目录。
3. 按文件名编号从 `01-...sql` 执行到 `61-...sql`。
4. **每次只打开一个文件**，把该文件内容粘贴到 CloudBase SQL 窗口并执行；成功后再执行下一条。
5. 不要把多个文件的内容拼在一起执行。

## 执行完成后检查

在 SQL 窗口执行：

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('tribe_players','tribe_friendships','tribe_friend_requests','tribe_active_raids','tribe_raids')
order by table_name;
```

应返回 5 张表。再执行：

```sql
select proname
from pg_proc
where proname in ('tribe_uid','tribe_async_raid')
order by proname;
```

应返回 2 个函数。

## 注意

- 提示 `already exists`、`already enabled` 属于重复执行提示，不影响使用。
- SQL 全部成功后，再上传静态托管里的 `index.html`。
