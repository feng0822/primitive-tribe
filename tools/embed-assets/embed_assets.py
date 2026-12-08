# -*- coding: utf-8 -*-
import json, re, os, io, base64, sys
from PIL import Image
WS = r'C:\Users\feng\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.sessions\38455894737279234\agents\m_0cweCF6bmpt'
ROOT = r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game'
mapping = json.load(open(os.path.join(WS, 'cdn_map.json'), encoding='utf-8'))
mapping.update({
    'https://aka.doubaocdn.com/s/UnTfLuvx5W': os.path.join(ROOT, r'assets\v009\neighbor-river.png'),
    'https://aka.doubaocdn.com/s/3BJ6ZsUdk9': os.path.join(ROOT, r'assets\v009\neighbor-rock.png'),
    'https://aka.doubaocdn.com/s/I6LHoXaVsV': os.path.join(ROOT, r'assets\v007\worker-source.png'),
    'https://aka.doubaocdn.com/s/0XHYW7wgsY': os.path.join(ROOT, r'assets\original\tasks.jpg'),
})
html = open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(WS, 'hosted_index.html'), encoding='utf-8').read()
slugs = sorted(set(re.findall(r'https://aka\.doubaocdn\.com/s/[A-Za-z0-9]+', html)))
ICON = re.compile(r'^(wood|stone|boar|egg)-([1-5]|t[1-3])\.png$')
CAP = {
    'village_v013.jpg': (1600, 82), 'village-main-clean.png': (900, 82),
    'field-clean.png': (900, 82), 'worker-source.png': (640, 82),
    'gather.png': (504, 82), 'love.png': (400, 82), 'dragon.png': (400, 82),
    'warehouse.png': (640, 82), 'neighbor-river.png': (1200, 80),
    'neighbor-rock.png': (1200, 80), 'task-button.png': (256, 85),
    'worker-cutout.png': (420, 90),
}
KEEP = ('guide-hd.webp', 'tasks.jpg', 'tasks-src', 'avatar_red_head.jpg',
        'avatar_guide3.jpg', 'taskgirl_face.jpg', 'house_art_clean.jpg')
total = 0
report = []
for u in slugs:
    p = mapping[u]
    name = os.path.basename(p)
    raw = open(p, 'rb').read()
    if name in KEEP:
        mime = 'image/webp' if name.endswith('.webp') else 'image/jpeg'
        data = raw
    else:
        im = Image.open(io.BytesIO(raw))
        im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
        if ICON.match(name):
            cap, q = 256, 80
        else:
            cap, q = CAP.get(name, (900, 82))
        w, h = im.size
        scale = min(1.0, cap / max(w, h))
        if scale < 1.0:
            im = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, 'WEBP', quality=q, method=6)
        data = buf.getvalue()
        mime = 'image/webp'
    uri = 'data:%s;base64,%s' % (mime, base64.b64encode(data).decode('ascii'))
    total += len(data)
    report.append((len(raw), len(data), name))
    html = html.replace(u, uri)
# 旧存档里保存的失效 CDN 头像迁移回默认头像
html, n1 = re.subn(
    r"state\.chiefAvatar = String\(state\.chiefAvatar \|\| '(data:[^']+)'\);",
    lambda m: m.group(0) + "\n  if (state.chiefAvatar.indexOf('https://aka.doubaocdn.com') === 0) state.chiefAvatar = FRIEND_DEFAULT_AVATAR;",
    html, count=1)
# 世界卡片背景 url() 加引号，兼容 data URI
html, n2 = html.replace("url(' + world.scene + ')", 'url("\' + world.scene + \'")'), 1
assert 'aka.doubaocdn.com/s/' not in html, 'still has cdn slug'
outdir = os.path.join(WS, 'primitive-tribe-fix')
os.makedirs(outdir, exist_ok=True)
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(outdir, '原始人来了-联机版-修复破图.html')
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
print('embedded_bytes', total, 'html_bytes', len(html.encode('utf-8')))
print('migration_patch', n1, 'url_quote_patch', n2)
for a, b, n in sorted(report, key=lambda x: -x[1])[:12]:
    print(a, '->', b, n)
print('OUT', out)
