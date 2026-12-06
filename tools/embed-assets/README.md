# 原始人来了 · 联机版资源内嵌工具

## 为什么有这个目录

联机版原来把 50 张图放在临时图床（aka.doubaocdn.com），链接全部过期（404），
线上页面满屏破图。修复办法是把这些图压缩后以 base64 内嵌进 index.html，
让整页变成不依赖任何外链的单文件。

## 目录内容

- `embed_assets.py`：内嵌脚本。读 `cdn_map.json`，按用途压缩图片后写入 HTML。
- `cdn_map.json`：图床链接 → 本地原图路径的映射（50 条）。
- `原始联机版-含失效链接.html`：修复前的线上原版（仅作对照，不要用它上线）。

## 产物位置

`..\原始人来了-联机版-修复破图.html`（约 5.4 MB，已上传到静态托管并验证）

## 重新生成步骤

在仓库 `primitive-tribe-game` 存在的前提下：

```
python embed_assets.py
```

脚本依赖：Python 3、Pillow。输出到脚本同级的 `primitive-tribe-fix` 目录。

## 注意

- 新版本请勿再引用 aka.doubaocdn.com 的临时链接，它们会过期。
- 以后要换图，先改 `cdn_map.json` 里的本地路径，再重跑脚本。
- 老存档里保存过的失效头像链接，会在启动时自动迁回默认头像。
