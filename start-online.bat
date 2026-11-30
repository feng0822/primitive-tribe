@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动本地联机服务器...
echo 浏览器打开后请保持这个窗口不要关闭；关闭窗口就断开本地服务。
start "" cmd /c "timeout /t 1 >nul & start "" http://127.0.0.1:8791/index.html"
node serve.js
pause
