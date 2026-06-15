# OpenClaw Job Copilot - 快速开始指南

## 项目概述

OpenClaw Job Copilot 是一个多平台智能求职助手，支持：

| 平台 | 方式 | 功能 |
|------|------|------|
| **LinkedIn** | Python 自动化 | 职位搜索、Easy Apply、简历生成 |
| **Indeed** | Python 自动化 | 职位搜索、自动申请 |
| **BOSS 直聘** | 浏览器插件 | 职位搜索、自动投递、AI 筛选 |

---

## 一键启动

### Windows

双击运行 `start.bat` 或在 PowerShell 中运行：

```powershell
.\start.ps1
```

### 启动菜单选项

```
[1] 安装依赖          - 安装 Python 依赖和 Playwright 浏览器
[2] 启动主程序        - LinkedIn/Indeed 自动投递
[3] 启动 Dashboard    - Web 仪表盘 (http://127.0.0.1:8501)
[4] 启动全部          - 同时启动主程序和 Dashboard
[5] 安装浏览器插件    - 打开插件目录和安装指南
[6] 同步配置到插件    - 将主项目配置同步到浏览器插件
[7] 配置向导          - 打开配置文件编辑
[8] 查看 README       - 查看项目文档
[9] 退出
```

---

## 配置文件

### 主配置文件

| 文件 | 说明 |
|------|------|
| `.env` | 环境变量（账号、API Key） |
| `config/app_config.py` | 应用配置（投递参数、LLM 设置） |
| `config/search_config.yaml` | 搜索配置（职位关键词、地点） |

### 插件配置

插件配置会自动从主项目同步，也可以在浏览器中点击插件图标 → 设置 进行修改。

---

## 浏览器插件安装

### 方式一：Chrome Web Store（待发布）

暂未发布到 Chrome Web Store。

### 方式二：开发者模式加载

1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions/`
3. 开启右上角的「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择目录：`extensions/boss-assistant`
6. 安装完成，访问 https://www.zhipin.com 即可使用

---

## 使用流程

### LinkedIn/Indeed 自动投递

1. **配置账号**
   ```bash
   # 编辑 .env 文件
   linkedin_email="your_email@example.com"
   linkedin_password="your_password"
   llm_api_key="your_gemini_api_key"
   ```

2. **启动服务**
   ```bash
   # 运行启动脚本，选择 [4] 启动全部
   .\start.bat
   ```

3. **查看进度**
   - 访问 http://127.0.0.1:8501 查看 Dashboard

### BOSS 直聘自动投递

1. **安装插件**（见上方安装步骤）

2. **配置 API Key**
   - 点击插件图标 → 设置
   - 填入 LLM API Key（推荐 Gemini）

3. **开始使用**
   - 访问 https://www.zhipin.com
   - 页面右侧会出现浮动面板
   - 点击「开始投递」

---

## 项目结构

```
openclaw-job-copilot/
├── main.py                 # 主程序入口
├── dashboard.py            # Dashboard 入口
├── start.bat               # Windows 启动脚本
├── start.ps1               # PowerShell 启动脚本
│
├── config/                 # 配置文件
│   └── app_config.py
│
├── src/                    # 源代码
│   ├── job_manager/        # 职位管理（LinkedIn/Indeed）
│   ├── llm/                # LLM 集成
│   ├── resume_builder/     # 简历生成
│   ├── dashboard/          # Web 仪表盘
│   └── telegram/           # Telegram 通知
│
├── extensions/             # 浏览器插件
│   ├── boss-assistant/     # BOSS 直聘助手（自研）
│   ├── boss_batch_push/    # 油猴脚本（参考）
│   └── boss-auto-delivery/ # React 插件（参考）
│
└── scripts/                # 工具脚本
    ├── sync_config_to_extension.py  # 配置同步
    └── generate_icons.py            # 图标生成
```

---

## 常见问题

### Q: 如何获取 Gemini API Key？

1. 访问 https://aistudio.google.com/apikey
2. 登录 Google 账号
3. 点击「Create API Key」
4. 复制 API Key 到 `.env` 文件

### Q: 为什么 LinkedIn 登录失败？

- 检查账号密码是否正确
- 首次运行可能需要手动完成验证码
- 建议关闭两步验证或使用应用专用密码

### Q: BOSS 直聘插件不显示？

- 确保已正确加载插件
- 刷新 BOSS 直聘页面
- 检查是否在 zhipin.com 域名下

### Q: 如何查看投递记录？

- **主程序**：查看 `data/output/` 目录
- **插件**：点击浮动面板中的「投递记录」

---

## 技术支持

- **GitHub Issues**: https://github.com/haojiubujian3812/openclaw-job-copilot/issues
- **文档**: 查看 `DEVELOPMENT_GUIDE.md` 和 `extensions/README.md`
