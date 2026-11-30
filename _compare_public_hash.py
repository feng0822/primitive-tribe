import urllib.request, pathlib, hashlib, json
url = 'https://cultural-sparrow-d5ey9ed15916270-1541635597.tcloudbaseapp.com/index.html'
local = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\index.html')
req = urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0','Cache-Control':'no-cache'})
with urllib.request.urlopen(req, timeout=20) as r:
    public = r.read()
    status = r.status
    last = r.headers.get('Last-Modified')
local_bytes = local.read_bytes()
print(json.dumps({
    'status': status,
    'lastModified': last,
    'publicBytes': len(public),
    'localBytes': len(local_bytes),
    'publicSha256': hashlib.sha256(public).hexdigest(),
    'localSha256': hashlib.sha256(local_bytes).hexdigest(),
    'identical': public == local_bytes
}, ensure_ascii=False, indent=2))
