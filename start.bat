@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul

cd /d "%~dp0"

echo ============================================
echo 认知评估系统 本地运行 脱敏演示版启动器
echo ============================================

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 22+。
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 npm，请先安装 Node.js 自带 npm。
  pause
  exit /b 1
)

for /f %%v in ('node -p "process.versions.node"') do set NODE_VER=%%v
for /f "tokens=1 delims=." %%m in ("%NODE_VER%") do set NODE_MAJOR=%%m
if %NODE_MAJOR% LSS 22 (
  echo [错误] 当前 Node.js 版本为 %NODE_VER%，本项目后端使用 node:sqlite，需要 22+。
  pause
  exit /b 1
)

netstat -ano | findstr ":5000" >nul
if not errorlevel 1 (
  echo [错误] 端口 5000 已被占用，请关闭占用进程后重试。
  pause
  exit /b 1
)

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
  echo [提示] 已自动创建 .env（来源 .env.example）
)

if not exist "backend\node_modules" (
  echo [步骤] 正在安装后端依赖...
  cd backend
  call npm install
  if errorlevel 1 (
    echo [错误] 后端依赖安装失败。
    pause
    exit /b 1
  )
  cd ..
)

echo [步骤] 正在启动后端服务...
start "NeuroTrack-Backend" cmd /k "cd /d %~dp0backend && npm run start"

echo [步骤] 等待服务启动...
timeout /t 3 >nul

start "" "http://127.0.0.1:5000"

echo [完成] 浏览器已打开： http://127.0.0.1:5000
echo [说明] 关闭后端请关闭标题为 NeuroTrack-Backend 的命令窗口。
pause
