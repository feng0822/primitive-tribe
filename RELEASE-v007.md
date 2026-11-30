# 《原始人来了》复刻版 v007 发布记录

- 版本：v007（满窗口自适应重构）
- 发布日期：2026-11-24
- 可玩链接：https://aka.doubaocdn.com/s/72RK6nU4O1
- 预览图：https://aka.doubaocdn.com/s/0ceqUTxWdI
- 主源文件：`index.html`
- 发布前备份：`_backup/index-v7b-final2.html`

## 本版完成内容

1. 去掉固定 640×1000 画布与 26px 底部安全条，改为 `100dvh` 满窗口布局。
2. 顶部 HUD 自适应横排，四资源胶囊等分；右侧工具列按 `--u` 缩放。
3. 木材、石头、肉、鸟蛋使用归一化随机落点 `{u,v,seed}`，刷新与重开保持位置。
4. 采集时资源贴图、绳索、透明族人组成一个搬运组，只做单向向下位移，不再原地往返。
5. 倒计时挂在每组第一个族人身上，随组下行，不再悬在已空的资源点上方。
6. 村庄改为“清晰场景层 + 两侧氛围边”：不再用满窗口模糊底图硬裁。
7. 村庄任务牌：原底图左侧被裁断的旧牌用窄木牌覆盖，保留右侧红发头像。
8. 三栏信息卡、爱的小屋气泡、大屋木牌均精确覆盖旧 UI，且可真实点击。
9. 草地使用纯草裁片，去掉旧 HUD、旧任务按钮和旧图标；任务入口由右侧栏承担。
10. 修复派遣弹窗点击穿透、信息卡点击穿透、族人黑方块等历史问题。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| 采集完整流程 `dynamic-gather-playthrough.py` | 64 / 64 通过 |
| 四尺寸同时搬运 `v007-active-check.py` | 40 / 40 通过 |
| 村庄导航 `v007-village-nav-check.py` | 40 / 40 通过 |
| 五尺寸布局 `v007-layout-check.py` | 5 / 5 无滚动、无节点重叠、无出界 |
| 公网链接实玩 `public-smoke.py` | 7 / 7 通过，无 console error、无资源请求失败 |

五尺寸：360×800、390×844、640×1000、1280×720、1920×1080。

## 素材

- 村庄去水印底图：`https://aka.doubaocdn.com/s/Tm15VtHTUo`
- 纯草地底图：`https://aka.doubaocdn.com/s/XUgl2rIIuf`
- 透明族人：`https://aka.doubaocdn.com/s/1pVhRiKN2e`
- 木材：`https://aka.doubaocdn.com/s/SgVL9zjxF2`
- 石头：`https://aka.doubaocdn.com/s/jCBifrEUu9`
- 肉：`https://aka.doubaocdn.com/s/M7eD9MijO7`
- 鸟蛋：`https://aka.doubaocdn.com/s/o1atUzliUp`

## 存档

- localStorage key：`primitiveTribeReboot_v1`
- 落点字段：`state.spots = {wood:{u,v,seed}, stone:{...}, meat:{...}, egg:{...}}`
