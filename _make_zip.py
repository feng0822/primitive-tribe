import zipfile, pathlib
src = pathlib.Path(r'C:\Users\feng\Desktop\原始人来了-静态托管上传\index.html')
dst = pathlib.Path(r'C:\Users\feng\Desktop\原始人来了-静态托管.zip')
with zipfile.ZipFile(dst, 'w', compression=zipfile.ZIP_DEFLATED) as z:
    z.write(src, arcname='index.html')
print(dst.stat().st_size)
with zipfile.ZipFile(dst) as z:
    for info in z.infolist():
        print(info.filename, info.file_size, info.compress_size)
