#!/bin/bash
# 定位到脚本所在的目录
cd "$(dirname "$0")"

echo "正在启动单词检查器服务..."
echo "请保持此窗口开启，直接关闭即可停止服务。"

# 检查 8080 端口是否被占用，如果没有则启动服务器
if ! lsof -i:8080 > /dev/null; then
    # 后台启动服务器
    python3 -m http.server 8080 &
    # 记录 PID 以便关闭
    SERVER_PID=$!
    sleep 1
else
    echo "服务已经在运行中。"
fi

# 自动打开浏览器
open "http://localhost:8080"

# 保持脚本运行，捕获关闭信号
trap "kill $SERVER_PID" EXIT
wait
