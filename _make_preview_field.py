import pathlib
src = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\index.html')
dst = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\_preview-field.html')
html = src.read_text(encoding='utf-8')
html = html.replace('tutorialDone:false', 'tutorialDone:true').replace("view:'village'", "view:'field'")
dst.write_text(html, encoding='utf-8')
print('bytes', dst.stat().st_size)
