#!/usr/bin/env pwsh
# OpenClaw Job Copilot - 一键启动脚本 (PowerShell)

$Host.UI.RawUI.WindowTitle = "OpenClaw Job Copilot"

Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║       OpenClaw Job Copilot - 智能求职助手                   ║" -ForegroundColor Cyan
Write-Host "║       Multi-Platform Job Application Assistant              ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# 设置项目根目录
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

# 检查 Python
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "[错误] 未检测到 Python，请先安装 Python 3.10+" -ForegroundColor Red
    Read-Host "按回车键退出"
    exit 1
}

# 检查 uv
if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    Write-Host "[提示] 未检测到 uv，正在安装..." -ForegroundColor Yellow
    pip install uv
}

function Show-Menu {
    Write-Host ""
    Write-Host "┌─────────────────────────────────────────────────────────────┐" -ForegroundColor DarkGray
    Write-Host "│  请选择要启动的服务：                                        │" -ForegroundColor DarkGray
    Write-Host "├─────────────────────────────────────────────────────────────┤" -ForegroundColor DarkGray
    Write-Host "│  [1] 安装依赖                                               │" -ForegroundColor White
    Write-Host "│  [2] 启动主程序 (LinkedIn/Indeed 自动投递)                  │" -ForegroundColor White
    Write-Host "│  [3] 启动 Dashboard (Web 仪表盘)                            │" -ForegroundColor White
    Write-Host "│  [4] 启动全部 (主程序 + Dashboard)                          │" -ForegroundColor White
    Write-Host "│  [5] 安装浏览器插件                                         │" -ForegroundColor White
    Write-Host "│  [6] 配置向导                                               │" -ForegroundColor White
    Write-Host "│  [7] 查看 README                                            │" -ForegroundColor White
    Write-Host "│  [8] 退出                                                   │" -ForegroundColor White
    Write-Host "└─────────────────────────────────────────────────────────────┘" -ForegroundColor DarkGray
    Write-Host ""
}

function Install-Dependencies {
    Write-Host ""
    Write-Host "[1/3] 正在安装 Python 依赖..." -ForegroundColor Green
    uv sync

    Write-Host ""
    Write-Host "[2/3] 正在安装 Playwright 浏览器..." -ForegroundColor Green
    uv run playwright install chromium

    Write-Host ""
    Write-Host "[3/3] 依赖安装完成！" -ForegroundColor Green
    Write-Host ""
    Read-Host "按回车键继续"
}

function Start-Main {
    Write-Host ""
    Write-Host "正在启动主程序..." -ForegroundColor Green
    Write-Host ""
    Write-Host "提示：请确保已在 .env 文件中配置好账号信息" -ForegroundColor Yellow
    Write-Host ""

    Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$ProjectRoot'; uv run python main.py"
}

function Start-Dashboard {
    Write-Host ""
    Write-Host "正在启动 Dashboard..." -ForegroundColor Green

    Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$ProjectRoot'; uv run python dashboard.py"

    Start-Sleep -Seconds 3
    Start-Process "http://127.0.0.1:8501"
}

function Start-All {
    Write-Host ""
    Write-Host "正在启动全部服务..." -ForegroundColor Green

    Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$ProjectRoot'; uv run python dashboard.py"
    Start-Sleep -Seconds 2
    Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$ProjectRoot'; uv run python main.py"
    Start-Sleep -Seconds 3
    Start-Process "http://127.0.0.1:8501"
}

function Install-Extension {
    Write-Host ""
    Write-Host "┌─────────────────────────────────────────────────────────────┐" -ForegroundColor DarkGray
    Write-Host "│  浏览器插件安装指南：                                        │" -ForegroundColor DarkGray
    Write-Host "├─────────────────────────────────────────────────────────────┤" -ForegroundColor DarkGray
    Write-Host "│  1. 打开 Chrome 浏览器                                      │" -ForegroundColor White
    Write-Host "│  2. 访问 chrome://extensions/                               │" -ForegroundColor White
    Write-Host "│  3. 开启右上角的"开发者模式"                                 │" -ForegroundColor White
    Write-Host "│  4. 点击"加载已解压的扩展程序"                               │" -ForegroundColor White
    Write-Host "│  5. 选择以下目录：                                          │" -ForegroundColor White
    Write-Host "│                                                             │" -ForegroundColor DarkGray
    Write-Host "│     $ProjectRoot\extensions\boss-assistant                  │" -ForegroundColor Cyan
    Write-Host "│                                                             │" -ForegroundColor DarkGray
    Write-Host "│  6. 安装完成后访问 https://www.zhipin.com 即可使用          │" -ForegroundColor White
    Write-Host "└─────────────────────────────────────────────────────────────┘" -ForegroundColor DarkGray
    Write-Host ""

    $extensionPath = Join-Path $ProjectRoot "extensions\boss-assistant"
    if (Test-Path $extensionPath) {
        explorer $extensionPath
    } else {
        Write-Host "[错误] 插件目录不存在: $extensionPath" -ForegroundColor Red
    }

    Read-Host "按回车键继续"
}

function Show-ConfigWizard {
    Write-Host ""
    Write-Host "┌─────────────────────────────────────────────────────────────┐" -ForegroundColor DarkGray
    Write-Host "│  配置向导                                                   │" -ForegroundColor DarkGray
    Write-Host "└─────────────────────────────────────────────────────────────┘" -ForegroundColor DarkGray
    Write-Host ""

    $envFile = Join-Path $ProjectRoot ".env"

    # 读取现有配置
    $config = @{}
    if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
            if ($_ -match '^([^#][^=]+)=(.*)$') {
                $config[$matches[1].Trim()] = $matches[2].Trim('"')
            }
        }
    }

    # LLM API Key
    Write-Host "当前 LLM API Key: $($config['llm_api_key'])" -ForegroundColor Yellow
    $llmKey = Read-Host "请输入新的 LLM API Key (直接回车跳过)"
    if ($llmKey) {
        $config['llm_api_key'] = $llmKey
    }

    # LinkedIn
    Write-Host ""
    Write-Host "当前 LinkedIn 邮箱: $($config['linkedin_email'])" -ForegroundColor Yellow
    $linkedinEmail = Read-Host "请输入 LinkedIn 邮箱 (直接回车跳过)"
    if ($linkedinEmail) {
        $config['linkedin_email'] = $linkedinEmail
    }

    $linkedinPwd = Read-Host "请输入 LinkedIn 密码 (直接回车跳过)"
    if ($linkedinPwd) {
        $config['linkedin_password'] = $linkedinPwd
    }

    # BOSS 直聘
    Write-Host ""
    Write-Host "当前 BOSS 直聘手机号: $($config['boss_phone'])" -ForegroundColor Yellow
    $bossPhone = Read-Host "请输入 BOSS 直聘手机号 (直接回车跳过)"
    if ($bossPhone) {
        $config['boss_phone'] = $bossPhone
    }

    # 保存配置
    Write-Host ""
    $save = Read-Host "是否保存配置? (y/n)"
    if ($save -eq 'y') {
        $content = @"
linkedin_email="$($config['linkedin_email'])"
linkedin_password="$($config['linkedin_password'])"

indeed_email=""

llm_api_key="$($config['llm_api_key'])"
llm_proxy=""

tg_token=""
tg_chat_id=""
tg_err_topic_id=""
tg_report_topic_id=""

# ==================== BOSS 直聘配置 ====================
boss_phone="$($config['boss_phone'])"
boss_password=""

# ==================== 智联招聘配置 ====================
zhilian_email=""
zhilian_password=""
"@
        Set-Content -Path $envFile -Value $content -Encoding UTF8
        Write-Host "配置已保存到 $envFile" -ForegroundColor Green
    }

    Read-Host "按回车键继续"
}

function Show-Readme {
    $readmeFiles = @(
        Join-Path $ProjectRoot "README.md"
        Join-Path $ProjectRoot "DEVELOPMENT_GUIDE.md"
        Join-Path $ProjectRoot "extensions\README.md"
    )

    foreach ($file in $readmeFiles) {
        if (Test-Path $file) {
            Start-Process $file
        }
    }
}

# 主循环
while ($true) {
    Show-Menu
    $choice = Read-Host "请输入选项 [1-8]"

    switch ($choice) {
        "1" { Install-Dependencies }
        "2" { Start-Main }
        "3" { Start-Dashboard }
        "4" { Start-All }
        "5" { Install-Extension }
        "6" { Show-ConfigWizard }
        "7" { Show-Readme }
        "8" {
            Write-Host ""
            Write-Host "感谢使用 OpenClaw Job Copilot！" -ForegroundColor Green
            Write-Host ""
            Start-Sleep -Seconds 1
            exit 0
        }
        default {
            Write-Host "[错误] 无效选项，请重新选择" -ForegroundColor Red
        }
    }
}
