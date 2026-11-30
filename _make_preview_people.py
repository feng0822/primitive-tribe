import pathlib
src = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\index.html')
dst = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\_preview-people.html')
html = src.read_text(encoding='utf-8')
html = html.replace('tutorialDone:false', 'tutorialDone:true')
html = html.replace('</body>', '<script>setTimeout(()=>{if(window.__primitiveDebug)window.__primitiveDebug.openFun("people");},1200);</script></body>')
dst.write_text(html, encoding='utf-8')
print('bytes', dst.stat().st_size)
