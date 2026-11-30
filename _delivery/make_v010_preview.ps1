Add-Type -AssemblyName System.Drawing

$root = 'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game'
$shots = Join-Path $root '_shots_v010'
$outDir = Join-Path $root '_delivery'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$out = Join-Path $outDir 'v010-preview.png'

$W = 1940; $H = 1160
$bmp = New-Object System.Drawing.Bitmap $W, $H
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$bg = [System.Drawing.Color]::FromArgb(239, 231, 205)
$g.Clear($bg)

$titleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(74, 52, 25))
$bodyBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(101, 75, 45))
$mutedBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(133, 104, 70))
$greenBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(77, 124, 42))
$panelBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(250, 246, 232))
$linePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(181, 138, 68), 2)
$accentPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(107, 145, 55), 4)

$fontTitle = New-Object System.Drawing.Font('Microsoft YaHei UI', 44, [System.Drawing.FontStyle]::Bold)
$fontSub = New-Object System.Drawing.Font('Microsoft YaHei UI', 20, [System.Drawing.FontStyle]::Regular)
$fontLabel = New-Object System.Drawing.Font('Microsoft YaHei UI', 24, [System.Drawing.FontStyle]::Bold)
$fontFoot = New-Object System.Drawing.Font('Microsoft YaHei UI', 17, [System.Drawing.FontStyle]::Regular)

$g.DrawString('原始人来了 · v010', $fontTitle, $titleBrush, 40, 34)
$g.DrawString('8 列草地 / 实时邻居世界 / 同资源拔河 / 8 件收藏品真实掉落', $fontSub, $mutedBrush, 44, 106)

$items = @(
  @{img='v010-field-640x1000.png'; label='8 列草地'},
  @{img='v010-tug-640x1000.png'; label='邻居世界 · 实时拔河'},
  @{img='v010-warehouse-640x1000.png'; label='仓库 · 8 件收藏品'}
)

$panelW = 600; $panelH = 900; $gap = 30; $x0 = 40; $y0 = 180
for ($i = 0; $i -lt $items.Count; $i++) {
  $x = $x0 + $i * ($panelW + $gap)
  $g.FillRectangle($panelBrush, $x, $y0, $panelW, $panelH)
  $g.DrawRectangle($linePen, $x, $y0, $panelW, $panelH)
  if ($i -eq 1) { $g.DrawLine($accentPen, $x + 1, $y0 + 1, $x + $panelW - 1, $y0 + 1) }
  $g.DrawString($items[$i].label, $fontLabel, $bodyBrush, [single]($x + 18), [single]($y0 + 12))

  $path = Join-Path $shots $items[$i].img
  $img = [System.Drawing.Image]::FromFile($path)
  $maxW = 560; $maxH = 820
  $scale = [Math]::Min($maxW / $img.Width, $maxH / $img.Height)
  $dw = [int]($img.Width * $scale); $dh = [int]($img.Height * $scale)
  $dx = $x + [int](($panelW - $dw) / 2)
  $dy = $y0 + 52 + [int](($maxH - $dh) / 2)
  $g.DrawImage($img, $dx, $dy, $dw, $dh)
  $img.Dispose()
}

$g.DrawString('草地 4 条增加到 8 条 · 邻居世界实时搬运 · 拔河 2 秒–5 分钟 · 8 件收藏品接入真实掉落', $fontFoot, $greenBrush, 40, 1104)

$dir = Split-Path -Parent $out
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)

$fontTitle.Dispose(); $fontSub.Dispose(); $fontLabel.Dispose(); $fontFoot.Dispose()
$titleBrush.Dispose(); $bodyBrush.Dispose(); $mutedBrush.Dispose(); $greenBrush.Dispose(); $panelBrush.Dispose(); $linePen.Dispose(); $accentPen.Dispose()
$g.Dispose(); $bmp.Dispose()
Write-Output $out
