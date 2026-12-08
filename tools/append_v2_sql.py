# -*- coding: utf-8 -*-
"""把 v2 结算 SQL（62-67）追加到整库安装脚本末尾，保持新装环境直接得到服务端权威结算。"""
from pathlib import Path

root = Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game')
parts = [
    '62-drop-async-raid-v1.sql',
    '64-alter-raids-settlement.sql',
    '65-alter-active-settlement.sql',
    '66-alter-players-streak.sql',
    '63-tribe_async_raid_v2.sql',
    '67-grant-async-raid-v2.sql',
]
block = '\n-- ===== v2 服务端权威结算（追加于 2026-12-08） =====\n'
for name in parts:
    text = (root / 'sql-split' / name).read_text(encoding='utf-8')
    lines = [l for l in text.splitlines() if not l.startswith('-- 逐条执行')]
    block += '\n'.join(lines).strip() + '\n'
for target in ['cloudbase-setup.sql', 'cloudbase-setup-one-shot.sql']:
    p = root / target
    old = p.read_text(encoding='utf-8')
    if 'v2 服务端权威结算' in old:
        print('skip ' + target)
        continue
    p.write_text(old.rstrip() + '\n' + block, encoding='utf-8')
    print('appended ' + target)