@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 请先安装 Node.js 20 或更新版本。
  pause
  exit /b 1
)
if not defined PORT set PORT=8787
echo 首页：http://127.0.0.1:%PORT%/index.html
echo 客厅：http://127.0.0.1:%PORT%/room.html
node server.cjs
pause
