import urllib.request, pathlib, re, json
url = 'https://cultural-sparrow-d5ey9ed15916270-1541635597.tcloudbaseapp.com/index.html'
local = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\index.html')
markers = ['ensurePeople','buyTotem','startHunt','startCave','grantMuralFragment','state.people','state.totem','state.hunter','state.cave','state.mural','图腾祈愿','猎人追踪','洞穴探险','远古壁画图鉴']
try:
    req = urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=20) as r:
        html = r.read().decode('utf-8', errors='replace')
        status = r.status
        last_modified = r.headers.get('Last-Modified')
except Exception as e:
    print(json.dumps({'error': repr(e)}, ensure_ascii=False))
    raise SystemExit(1)
local_html = local.read_text(encoding='utf-8')
def counts(s):
    return {m: s.count(m) for m in markers}
print(json.dumps({
    'status': status,
    'lastModified': last_modified,
    'publicBytes': len(html.encode('utf-8')),
    'localBytes': len(local_html.encode('utf-8')),
    'publicMarkers': counts(html),
    'localMarkers': counts(local_html),
    'publicVersion': re.search(r'veersion\s*:\s*(\d+)|version\s*:\s*(\d+)', html).group(0) if re.search(r'version\s*:\s*(\d+)', html) else None
}, ensure_ascii=False, indent=2))
