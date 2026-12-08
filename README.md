# 原始人来了 · Primitive Tribe

一个**单文件发布**的 HTML5 联机部落经营游戏：采集、造人、升级大屋，和邻居部落拔河抢资源，被抢了还能记仇复仇。源码用 **Vite + TypeScript 模块化**组织，构建产物是一个可直接打开 / 静态托管的 `index.html`。

- 在线试玩：<https://cultural-sparrow-d5ey9ed15916270-1541635597.tcloudbaseapp.com/index.html>
- 短链：<https://tinyurl.com/2ynf62nl>

> 公网版本需在腾讯云 CloudBase 静态托管覆盖上传 `dist/index.html` 后更新到最新。

## 截图

| 开屏向导 | 抢夺战力面板 | 每日签到 |
| --- | --- | --- |
| ![开屏](docs/images/opening.png) | ![战力](docs/images/raid-power.png) | ![签到](docs/images/checkin.png) |

移动端自适应底部横排菜单：

![移动端](docs/images/mobile.jpg)

## 特性

- **经营循环**：四种资源采集、人口增长、大屋/仓库升级、成就任务。
- **前期提速曲线**：Lv.1–5 产量随人数放大（每多 1 人 +60%，上限 9 人）、2 次采集升 1 级；Lv.12 起回归"人越多拖得越快、单次产量不变"，后期经济与 NPC 邻居不受影响。
- **联机抢夺**：好友码无账号身份；异步抢夺战报 + 复仇；实时拔河对战，接入族人特长 / 图腾「战意」/ 酋长号角战力加成。
- **邻居生态**：NPC 部落随时间成长、记仇、互抢，会挑仇人复仇入侵。
- **防守奖励**：防住入侵消气、连防称号。
- **每日签到**：7 天连签，第 7 天四资源各 200 + 巨大獠牙。
- **神龙探索**：外出期间寄纪念品、脚印加速刷新。
- **猎人追踪 / 洞穴探险 / 远古壁画图鉴 / 收藏品**。

## 技术栈

- 前端：原生 TypeScript（ES2020）、原生 DOM / CSS，无 UI 框架。
- 构建：Vite 5 + `vite-plugin-singlefile`（产物单文件、内联 JS/CSS）。
- 联机后端：腾讯云 CloudBase（PostgreSQL），JS SDK 直连；建表脚本见 [`cloudbase-setup.sql`](cloudbase-setup.sql)。
- 测试：Playwright（`playwright-core` + 本机 Edge）驱动的端到端回归。
- 素材：永久 CDN（`aka.doubaocdn.com`），开屏向导图 WebP 化体积 −85%。

## 架构

源码按职责拆成 14 个 ES 模块，**保持原单文件的自上而下求值顺序**切片，数据依赖向后、函数声明跨模块提升，行为与重构前完全一致：

```mermaid
graph TD
  config[config 常量/素材/蓝图] --> state[state 默认存档/归一化]
  state --> people[people 族人/特长/图腾]
  people --> core[core 工具/经济公式/运行时变量]
  core --> world[world 邻居世界/拔河]
  world --> invasion[invasion 入侵/防守]
  invasion --> save[save 成本/存档导出导入]
  save --> online[online 好友码/云同步/抢夺]
  online --> field[field 草地/搬运/收藏品]
  field --> render[render 渲染/布局/结算]
  render --> gameplay[gameplay 图腾/狩猎/洞穴/酋长技能]
  gameplay --> modal[modal 弹窗渲染]
  modal --> actions[actions 交互动作/采集/签到]
  actions --> main[main 启动/离线结算/事件绑定]
```

- 跨模块共享的可变运行时变量（`raidBusy`、各类 timer 等）收敛到 `core.ts` 的 `rt` 对象，避免 ES 模块导入绑定不可写的问题。
- 存档状态 `state` 通过 `setState` setter 跨模块重置。
- 调试 / 回归接口统一挂在 `window.__primitiveDebug`。

### 好友抢夺结算：服务端权威（v2）

联机模式下好友抢夺的胜负与资源增减**全部由数据库函数裁决**，客户端只负责演出与只读展示：

- `public.tribe_async_raid(p_defender_code, p_resource, p_workers, p_active_id)`：`plpgsql SECURITY DEFINER`，单事务内完成 ① 兵力钳制到攻击方服务端人口；② 守备按防守方服务端 `population/elites/village_level` 重算（不信任客户端上传值）；③ 概率判胜负；④ 双方 `resources` 原子增减（受仓库容量钳制）；⑤ 防守成功发放服务端奖励并累计 `defense_streak/guard_titles`；⑥ 写 `tribe_raids` 战报与 `tribe_active_raids` 结算回写（`status='settled'`，保留 `expires_at` 供防守方 12s 演出窗口）。
- 客户端 `online.ts` 不再本地记账：`resolveWorldTug` / `pullRaids` 去掉本地加减，统一 `refreshOwnEconomy()` 回读自己行的权威资源；`pullActiveRaids` 拉取 active + settled，settled 行到窗口结束才弹服务端终局战报。
- 45 秒同目标冷却、资源白名单、兵力上限均在函数内校验；`anon/authenticated` 仅授予该函数 EXECUTE。
- 部署顺序：`sql-split/` 62 → 64 → 65 → 66 → 63 → 67（先删旧三参签名、加列，再建四参函数、授权）；整库脚本 `cloudbase-setup.sql` 已含同序 v2 block。
- 单机 / mock 模式保留旧本地结算路径，三套 Playwright 回归不受影响。

## 目录结构

```
primitive-tribe-game/
├─ app/index.html        # Vite HTML 模板（DOM 骨架 + 内联 CSS）
├─ src/                  # 14 个 TypeScript 模块
├─ tests/                # Playwright 回归（run-all.js 汇总）
├─ docs/images/          # README 截图
├─ dist/index.html       # 构建产物（单文件，发布用）
├─ index.html            # 根发布副本（= dist/index.html）
├─ cloudbase-setup.sql   # 联机后端建表脚本（含 v2 结算 block）
├─ sql-split/            # 控制台逐条执行脚本（62–67 为 v2 结算迁移）
├─ tools/embed-assets/   # 发布单文件图片内嵌工具（embed_assets.py + cdn_map.json）
├─ vite.config.ts / tsconfig.json / package.json
└─ RELEASE-v016.md       # 版本变更记录
```

## 本地开发

```bash
npm install
npm run dev        # Vite 开发服务器（app/ 为根）
npm run build      # 产出单文件 dist/index.html
npm run preview    # 预览构建产物
npm run typecheck  # tsc --noEmit（渐进式类型检查）
npm test           # 跑全部 Playwright 回归（需先 build，且本机有 Edge）
```

回归覆盖三套：战报复仇 / 防守奖励、战力加成 / 邻居生态 / 签到、前期提速 / 经济曲线；`tests/run-all.js` 校验各结果 `errors` 为空，任一失败即非零退出。

## 性能实测入档（改良项 4，2026-12-08）

托管线上版（`index.html`，单文件 5.16MB 全贴图内嵌）双口径实测：

| 口径 | 结果 |
| --- | --- |
| Lighthouse 13.7 mobile 模拟节流 | **9 分**（FCP 27.5s / LCP 27.6s / TBT 1.06s / CLS 0.78） |
| Lighthouse 13.7 desktop preset | **35 分**（FCP 4.89s / LCP 4.90s / TBT 27ms / CLS 0.61） |
| 真实无节流冷加载（Edge headless 新 context） | **FCP 2.54s / LCP 2.69s / load 3.31s**，传输 5.16MB |

- **口径解释**：单文件内嵌全部贴图是"静态托管零依赖 + 离线可开"的部署取舍；模拟慢 4G 下 5.16MB 下载 + 解析成为瓶颈，真实网络首屏 2.5s 属可玩水平。分数与真实体验须分开读。
- **已知缺陷入档（本次不修）**：CLS 0.61–0.78，加载期 canvas / 字体初始化引起布局偏移，列为后续优化项（路线图 ⑤ 的下一步）。
- **复跑**：`node tools/perf/measure.cjs`（真实首屏，三站对照）；`tools/perf/lh_run.ps1` / `lhd_run.ps1`（Lighthouse 双 preset）。汇总 `tools/perf/perf-summary.json`；原始审计 JSON 见象棋仓库 `tools/perf/raw/`（chess.ai repo）。
- 对照：象棋主站同口径 mobile 99 / desktop 100、真实 FCP 1.30s；象棋联机镜像 mobile 39 / desktop 54、真实 FCP 0.71s。

## 设计决策

- **单文件发布、模块化源码**：发布产物保持一个 `index.html`，便于静态托管与离线打开；源码按领域分层，便于维护与面试讲解。
- **重构保行为**：连续切片 + 原始求值顺序，配合三套端到端回归与整页截图自检，确保重构零行为差异。
- **前期-only 提速**：只加速新手期，后期回归原规则，避免"人越多物资越多"破坏经济。

## 路线图

- [x] ① 仓库化与文档
- [x] ② Vite + TypeScript 模块化源码
- [ ] ③ 单元测试 + GitHub Actions CI
- [x] ④ 服务端权威结算（好友抢夺 v2：兵力钳制/守备重算/原子增减/防守奖励服务端化；限流含 45s 冷却）
- [x] ⑤ 性能 / 质量量化指标（2026-12-08 实测入档：Lighthouse 双 preset + 真实首屏；CLS 缺陷已定位列为下一优化项）
- [ ] ⑥ CI/CD 自动部署 + 错误监控

## 声明

个人学习项目。游戏素材为 AI 生成并经处理，托管于永久 CDN。