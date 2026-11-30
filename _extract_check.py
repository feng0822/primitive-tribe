import re, pathlib
p = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\index.html')
html = p.read_text(encoding='utf-8')
scripts = re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>', html, flags=re.S)
out = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\_check.js')
out.write_text('\n;\n'.join(scripts), encoding='utf-8')
print('scripts', len(scripts), 'bytes', out.stat().st_size)
