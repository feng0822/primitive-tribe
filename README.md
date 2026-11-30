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

## 目录结构

```
primitive-tribe-game/
├─ app/index.html        # Vite HTML 模板（DOM 骨架 + 内联 CSS）
├─ src/                  # 14 个 TypeScript 模块
├─ tests/                # Playwright 回归（run-all.js 汇总）
├─ docs/images/          # README 截图
├─ dist/index.html       # 构建产物（单文件，发布用）
├─ index.html            # 根发布副本（= dist/index.html）
├─ cloudbase-setup.sql   # 联机后端建表脚本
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

## 设计决策

- **单文件发布、模块化源码**：发布产物保持一个 `index.html`，便于静态托管与离线打开；源码按领域分层，便于维护与面试讲解。
- **重构保行为**：连续切片 + 原始求值顺序，配合三套端到端回归与整页截图自检，确保重构零行为差异。
- **前期-only 提速**：只加速新手期，后期回归原规则，避免"人越多物资越多"破坏经济。

## 路线图

- [x] ① 仓库化与文档
- [x] ② Vite + TypeScript 模块化源码
- [ ] ③ 单元测试 + GitHub Actions CI
- [ ] ④ 服务端权威结算 + 权限 / 限流
- [ ] ⑤ 性能 / 质量量化指标
- [ ] ⑥ CI/CD 自动部署 + 错误监控

## 声明

个人学习项目。游戏素材为 AI 生成并经处理，托管于永久 CDN。