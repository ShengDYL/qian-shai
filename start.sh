#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

echo "============================================"
echo "认知评估系统 本地运行 脱敏演示版启动器"
echo "============================================"

if ! command -v node >/dev/null 2>&1; then
  echo "[错误] 未检测到 Node.js，请先安装 Node.js 22+。"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[错误] 未检测到 npm，请先安装 npm。"
  exit 1
fi

NODE_VER=$(node -p "process.versions.node")
NODE_MAJOR=${NODE_VER%%.*}
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "[错误] 当前 Node.js 版本为 $NODE_VER，本项目后端使用 node:sqlite，需要 22+。"
  exit 1
fi

if lsof -i :5000 >/dev/null 2>&1; then
  echo "[错误] 端口 5000 已被占用，请关闭占用进程后重试。"
  exit 1
fi

if [ ! -f ".env" ]; then
  cp ".env.example" ".env"
  echo "[提示] 已自动创建 .env（来源 .env.example）"
fi

if [ ! -d "backend/node_modules" ]; then
  echo "[步骤] 正在安装后端依赖..."
  (cd backend && npm install)
fi

echo "[步骤] 启动后端服务..."
(cd backend && npm run start) &
BACKEND_PID=$!

sleep 3

URL="http://127.0.0.1:5000"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  open "$URL" >/dev/null 2>&1 || true
fi

echo "[完成] 浏览器访问地址：$URL"
echo "[说明] 按 Ctrl+C 结束脚本，或 kill $BACKEND_PID 停止后端。"
wait $BACKEND_PID
