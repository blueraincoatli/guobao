@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0design\flow-v1"
where node >nul 2>nul
if errorlevel 1 (
  echo 未找到 Node.js。请安装 Node.js 后重新双击本文件。
  pause
  exit /b 1
)
echo 正在启动义体过保客厅，请保持此窗口开启。
if not defined PORT set PORT=8787
echo 启动后请在电脑浏览器打开 http://127.0.0.1:%PORT%/room.html
echo 两部手机连接相同 Wi-Fi，扫描电脑页面上的二维码加入。
node server.cjs
pause
endlocal
