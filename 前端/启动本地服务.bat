@echo off
rem 燕山大学生活指南 · 本地服务启动脚本
rem 双击即可在 http://localhost:8080 访问
set "NODE_DIR=%LOCALAPPDATA%\Programs\kimi-desktop\resources\resources\runtime"
cd /d "%~dp0"
"%NODE_DIR%\node.exe" node_modules\vite\bin\vite.js preview --port 8080 --host
