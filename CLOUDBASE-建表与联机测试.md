# CloudBase 建表 + 联机验收：一步一步做

环境 ID：`cultural-sparrow-d5ey9ed15916270`（PostgreSQL 模式）

> 2026-11-26 已验收：`tribe_players`、`tribe_raids`、`tribe_async_raid` 均已存在；两个匿名账号互加好友后，A 成功抢走 B 的 90 肉，B 重新上线收到好友动态提示和红点，资源从 90 扣到 0。下面是完整步骤，留作换环境/复查用。

---

## 一、打开 SQL 编辑器

直接打开这个链接（已带环境 ID）：

`https://tcb.cloud.tencent.com/dev?envId=cultural-sparrow-d5ey9ed15916270#/db/postgres/sql-editor`

如果提示登录，用你这个环境的腾讯云账号登录；如果页面没直接跳到 SQL 编辑器：

1. 进入 CloudBase 控制台；
2. 左上角/顶部环境选择 `cultural-sparrow-d5ey9ed15916270`；
3. 左侧菜单：**数据库 → PostgreSQL → SQL 编辑器**（有的版本显示为「数据库 → SQL 编辑器」）。

---

## 二、执行建表脚本

1. 用记事本/VS Code 打开本目录的 `cloudbase-setup.sql`；
2. 全选（Ctrl+A）→ 复制（Ctrl+C）；
3. 在 SQL 编辑器里新建查询，粘贴全部内容；
4. 点击「执行 / 运行 / Run」；
5. 等到结果区显示执行成功、没有红色报错。

脚本会创建：

- `public.tribe_players`：玩家资料、6 位好友码、好友列表、资源
- `public.tribe_raids`：谁抢了谁、抢了什么、多少、输赢
- `public.tribe_async_raid(...)`：服务器判定胜负并原子扣资源的函数
- 对应的 GRANT / RLS 策略，让匿名登录用户只能写自己的资料

脚本里的 `create table if not exists` 和 `drop policy if exists` 意味着：**重复执行是安全的**。

> 如果编辑器只执行选中的一段：先 Ctrl+A 全选，再点执行；不要只选中第一段。

---

## 三、确认建表成功

在 SQL 编辑器再执行下面两段，应该分别返回 2 行和 1 行：

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('tribe_players', 'tribe_raids');
```

```sql
select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name = 'tribe_async_raid';
```

也可以在左侧表列表里直接看到 `tribe_players`、`tribe_raids`；在函数列表里看到 `tribe_async_raid`。

---

## 四、回到游戏连接

### 公网：免费版不要加“安全域名”
CloudBase 免费体验版的安全域名功能不可用，控制台会提示升级套餐；**不要为了这个升级**。

免费做法：把游戏放到 CloudBase 自带的 **静态网站托管**，用它分配的默认域名打开。

1. 打开 CloudBase 控制台：`https://tcb.cloud.tencent.com/dev?envId=cultural-sparrow-d5ey9ed15916270`
2. 左侧点「静态网站托管」；
3. 首次进入若提示开通，点开通（免费体验版自带静态托管，按流量扣资源点）；
4. 上传 `index.html` 到根目录；
5. 打开页面显示的默认域名；首次可能看到 CloudBase 的访问提示页，点继续；
6. 回游戏好友面板点「重新连接 / 检查数据库」。

静态网站托管开通后，CloudBase 会自动新增一个静态托管默认安全域名，SDK 可以直接调用，不需要手工加白名单。默认域名适合个人/少量朋友，有访问频率限制和可能的访问提示页；要完全无提示、绑自己的域名，才需要付费套餐和备案。

**已部署并验证的免费公网地址**：`https://cultural-sparrow-d5ey9ed15916270-1541635597.tcloudbaseapp.com/index.html`
- 2026-11-26 用 Edge 无头浏览器实测：匿名登录成功，`profileReady=true`，好友码生成，CloudBase 请求全部 200/201，无 CORS 报错。
- 这个域名和旧公网、本地 `127.0.0.1` 是不同 origin，第一次打开会生成**新的好友码**；旧好友码不会自动带过来。

旧的 `https://4mkb2acyfucdj.doubao.link` 公网地址无法免费加入安全域名，因此不要继续在这个地址上排查好友码。

本地开发用 `start-online.bat` 时，`127.0.0.1` 属于默认本地安全域名，不需要额外添加。

1. 打开免费公网版：`https://cultural-sparrow-d5ey9ed15916270-1541635597.tcloudbaseapp.com/index.html`
   或本地联机：双击 `start-online.bat`，打开 `http://127.0.0.1:8791/index.html`
2. 进入草地，点右侧「好友」；
3. 点「重新连接 / 检查数据库」；
4. 顶部状态应从「云数据库还没有建表」变成「云同步已连接」；
5. 面板里出现你自己的 6 位好友码，说明你的资料行已经建好。

注意：**不要直接双击 `index.html` 用 `file://` 联机**。CloudBase 匿名登录在 `file://` 下会被 CORS 拦，单机可以玩，联机必须用公网链接或 `start-online.bat` 的 HTTP 地址。

---

## 五、双人联机验收（建议按这个顺序）

匿名登录是按浏览器本地身份算的：**同一个浏览器普通窗口开两个标签，会变成同一个账号**。要用两个身份：

- 浏览器 A：普通窗口
- 浏览器 B：无痕/InPrivate 窗口，或另一个浏览器

步骤：

1. A 打开游戏 → 好友 → 复制自己的 6 位好友码；
2. B 打开游戏 → 好友 → 输入 A 的码 → 点「添加」；
3. B 也复制自己的码，发给 A；A 输入 B 的码 → 添加；
4. A、B 都点「刷新好友资料」，好友列表里应看到对方；
5. A 点好友 B 的「串门」；
6. 选一个资源（木材/石头/肉/鸟蛋），拖动「出战人数」滑杆；
7. 点「抢夺 XX」；
8. A 会看到 2.6 秒（赢）或 5.2 秒（输）的拔河动画；结果由服务器返回；
9. B 等最多 20 秒，或关掉重进，会收到「好友动态：XX 抢走了 …」提示，右侧「好友」按钮出现红点；B 的资源会扣掉；
10. B 再打开好友面板，能看到 A 的资料更新时间和资源变化。

同一好友 45 秒内不能重复抢，这是服务端冷却。

---

## 六、用 SQL 验证真实数据

抢完后在 SQL 编辑器执行：

```sql
select code, name, friends, resources, updated_at
from public.tribe_players
order by updated_at desc;
```

应该看到 A、B 两行；`friends` 里应有对方的 6 位码。

```sql
select id, attacker_code, defender_code, resource, amount, win, created_at
from public.tribe_raids
order by id desc
limit 10;
```

应该看到刚才那条抢夺日志，`amount` 是实际抢走的数量，`win` 是服务器判定结果。

---

## 七、常见报错对照

| 现象/报错 | 原因 | 处理 |
|---|---|---|
| `DATABASE_PGRST205` / `Could not find the table` | 表还没建，或 PostgREST 缓存没刷新 | 执行完整 SQL；等 10 秒；点游戏「重新连接」；仍不行就刷新页面 |
| `NOT_SIGNED_IN` | 环境没开匿名登录 | 控制台 → 身份认证/登录方式 → 开启匿名登录 |
| `PROFILE_MISSING` | 你的资料行还没建 | 好友面板点「同步我的村庄」，或「重新连接」 |
| `NOT_FRIEND` | 对方不在你的好友列表 | 先加对方好友码，刷新后再抢 |
| `RAID_COOLDOWN` | 45 秒内抢过同一好友 | 等 45 秒 |
| `permission denied for table` | GRANT/RLS 没执行完整 | 重新执行完整 `cloudbase-setup.sql`，不要只执行建表段 |
| `function tribe_async_raid does not exist` | 函数段没执行成功 | 检查 `information_schema.routines`，重新执行函数段 |
| `Failed to fetch` / CORS | 当前网页域名不在 CloudBase 的 Web 安全域名白名单；免费版无法手工添加 | 改用 CloudBase 静态托管的默认域名；不要升级套餐。若已是付费套餐，再在「HTTP 网关 → 跨域设置 → 安全域名」添加当前域名 |
| `CORS` / `null origin` | 用了 `file://` 打开 | 改用公网链接或 `start-online.bat` |
| SQL 编辑器报 `must be owner of table` | 当前不是这个环境/不是管理员角色 | 确认环境 ID 正确，换有 DDL 权限的账号 |
| `already exists` | 之前执行过一部分 | 脚本可重复执行；不要手动删表，先看是不是只缺函数/策略 |

---

## 八、做完后告诉我

你只需要回复一句：**「建好了」**。

我会用两个匿名身份做真实联调：加好友 → 串门 → 服务端判定抢夺 → 被抢提示 → SQL 日志核对；如果中间有报错，把 SQL 编辑器或游戏里的红字发我，我按报错改脚本/客户端。
