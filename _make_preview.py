import pathlib
src = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\index.html')
dst = pathlib.Path(r'C:\Users\feng\Doubao\chats\2026-11-24\new-chat\primitive-tribe-game\_preview-tutorialdone.html')
html = src.read_text(encoding='utf-8')
html2 = html.replace('tutorialDone:false', 'tutorialDone:true')
dst.write_text(html2, encoding='utf-8')
print('changed', html != html2, 'bytes', dst.stat().st_size)
