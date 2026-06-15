@echo off
chcp 65001 >nul
title OpenClaw Job Copilot - 一键启动

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║       OpenClaw Job Copilot - 智能求职助手                   ║
echo ║       Multi-Platform Job Application Assistant              ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

:: 设置项目根目录
set PROJECT_ROOT=%~dp0
cd /d "%PROJECT_ROOT%"

:: 检查 Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Python，请先安装 Python 3.10+
    pause
    exit /b 1
)

:: 检查 uv
uv --version >nul 2>&1
if errorlevel 1 (
    echo [提示] 未检测到 uv，正在安装...
    pip install uv
)

:: 显示菜单
:menu
echo.
echo ┌─────────────────────────────────────────────────────────────┐
echo │  请选择要启动的服务：                                        │
echo ├─────────────────────────────────────────────────────────────┤
echo │  [1] 安装依赖                                               │
echo │  [2] 启动主程序 (LinkedIn/Indeed 自动投递)                  │
echo │  [3] 启动 Dashboard (Web 仪表盘)                            │
echo │  [4] 启动全部 (主程序 + Dashboard)                          │
echo │  [5] 安装浏览器插件                                         │
echo │  [6] 查看 README                                            │
echo │  [7] 退出                                                   │
echo └─────────────────────────────────────────────────────────────┘
echo.

set /p choice="请输入选项 [1-9]: "

if "%choice%"=="1" goto install
if "%choice%"=="2" goto main
if "%choice%"=="3" goto dashboard
if "%choice%"=="4" goto all
if "%choice%"=="5" goto extension
if "%choice%"=="6" goto sync
if "%choice%"=="7" goto config
if "%choice%"=="8" goto readme
if "%choice%"=="9" goto end

echo [错误] 无效选项，请重新选择
goto menu

:install
echo.
echo [1/3] 正在安装 Python 依赖...
uv sync

echo.
echo [2/3] 正在安装 Playwright 浏览器...
uv run playwright install chromium

echo.
echo [3/3] 依赖安装完成！
echo.
pause
goto menu

:main
echo.
echo 正在启动主程序...
echo.
echo 提示：请确保已在 .env 文件中配置好账号信息
echo.
start "OpenClaw Main" cmd /k "cd /d "%PROJECT_ROOT%" && uv run python main.py"
goto menu

:dashboard
echo.
echo 正在启动 Dashboard...
echo.
start "OpenClaw Dashboard" cmd /k "cd /d "%PROJECT_ROOT%" && uv run python dashboard.py"
timeout /t 3 >nul
start http://127.0.0.1:8501
goto menu

:all
echo.
echo 正在启动全部服务...
echo.
start "OpenClaw Dashboard" cmd /k "cd /d "%PROJECT_ROOT%" && uv run python dashboard.py"
timeout /t 2 >nul
start "OpenClaw Main" cmd /k "cd /d "%PROJECT_ROOT%" && uv run python main.py"
timeout /t 3 >nul
start http://127.0.0.1:8501
goto menu

:extension
echo.
echo ┌─────────────────────────────────────────────────────────────┐
echo │  浏览器插件安装指南：                                        │
echo ├─────────────────────────────────────────────────────────────┤
echo │  1. 打开 Chrome 浏览器                                      │
echo │  2. 访问 chrome://extensions/                               │
echo │  3. 开启右上角的"开发者模式"                                 │
echo │  4. 点击"加载已解压的扩展程序"                               │
echo │  5. 选择以下目录：                                          │
echo │                                                             │
echo │     %PROJECT_ROOT%extensions\boss-assistant                 │
echo │                                                             │
echo │  6. 安装完成后访问 https://www.zhipin.com 即可使用          │
echo └─────────────────────────────────────────────────────────────┘
echo.
echo 正在打开插件目录...
start "" "%PROJECT_ROOT%extensions\boss-assistant"
goto menu

:sync
echo.
echo 正在同步配置到浏览器插件...
echo.
cd /d "%PROJECT_ROOT%"
uv run python scripts\sync_config_to_extension.py
echo.
pause
goto menu

:config
echo.
echo 正在打开配置文件...
echo.
start notepad "%PROJECT_ROOT%.env"
start notepad "%PROJECT_ROOT%config\app_config.py"
goto menu

:readme
echo.
start "" "%PROJECT_ROOT%README.md"
start "" "%PROJECT_ROOT%DEVELOPMENT_GUIDE.md"
start "" "%PROJECT_ROOT%extensions\README.md"
goto menu

:end
echo.
echo 感谢使用 OpenClaw Job Copilot！
echo.
timeout /t 2 >nul
exit /b 0
