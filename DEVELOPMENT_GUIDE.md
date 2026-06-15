# OpenClaw Job Copilot - 功能说明与二开指南

## 项目概述

OpenClaw Job Copilot 是一个基于 AI 的职位申请自动化工具，支持 LinkedIn 和 Indeed 平台的自动职位搜索与申请。项目使用 Playwright 进行浏览器自动化，集成多种 LLM 服务进行职位分析和简历生成。

---

## 核心功能模块

### 1. 职位搜索模块 (`src/job_manager/`)

#### 1.1 LinkedIn 职位管理器
**文件**: `src/job_manager/linkedin/job_manager_linkedin.py`

**功能**:
- 登录 LinkedIn 并进行职位搜索
- 解析搜索结果页面，提取职位信息
- 支持多种筛选条件（远程/混合/现场、经验级别、职位类型等）

**关键方法**:
```python
# 搜索职位
def search_jobs(self, search_config: SearchConfig) -> list[JobInfo]:
    # 构建搜索URL，执行搜索，解析结果
    
# 获取职位详情
def get_job_details(self, job_url: str) -> JobDetails:
    # 访问职位页面，提取描述、要求等信息
```

#### 1.2 Indeed 职位管理器
**文件**: `src/job_manager/indeed/job_manager_indeed.py`

**功能**:
- Indeed 平台职位搜索
- 处理 Indeed 的特殊页面结构

---

### 2. Easy Apply 自动申请模块

#### 2.1 LinkedIn Easy Apply
**文件**: `src/job_manager/linkedin/easy_applier_linkedin.py`

**核心流程**:
1. 检测职位是否支持 Easy Apply
2. 填写申请表单（自动填充个人信息）
3. 处理自定义问题（调用 LLM 生成答案）
4. 提交申请

**关键方法**:
```python
def apply_to_job(self, job_info: JobInfo, resume_text: str) -> ApplyResult:
    # 完整的申请流程
```

#### 2.2 智能问答系统
**文件**: `src/llm/apply_agent.py`

**功能**:
- 使用 LLM 分析职位描述
- 针对表单问题生成个性化答案
- 支持上下文感知的问题回答

---

### 3. 简历生成模块 (`src/resume_builder/`)

#### 3.1 简历管理器
**文件**: `src/resume_builder/resume_manager.py`

**功能**:
- 解析原始简历文本为结构化数据
- 根据职位描述生成定制化简历
- 支持多种简历样式

**核心流程**:
```
resume_text.txt → LLM解析 → structured_resume.yaml → 简历模板渲染 → PDF输出
```

#### 3.2 简历样式系统
**文件**: `src/resume_builder/resume_style/`

**支持的样式**:
- FAANGPath（推荐）
- Cloyola Grey
- Modern Blue
- Modern Grey
- Default
- Clean Blue

---

### 4. LLM 集成模块 (`src/llm/`)

#### 4.1 LLM 管理器
**文件**: `src/llm/llm_manager.py`

**支持的 LLM 提供商**:
| 提供商 | 配置值 | 推荐模型 |
|--------|--------|----------|
| Gemini | `gemini` | `gemini-3.1-flash-lite` |
| OpenAI | `openai` | `gpt-4o-mini` |
| Claude | `claude` | `claude-3-5-sonnet` |
| Ollama | `ollama` | `llama3` |
| OpenRouter | `openrouter` | 多种模型 |

#### 4.2 提示词系统
**文件**: `src/llm/prompts.py`

**提示词模板分类**:
- 职位评估提示词
- 简历生成提示词
- 问题回答提示词
- 技能分析提示词

---

### 5. 监控仪表盘 (`src/dashboard/`)

#### 5.1 实时监控
**文件**: `src/dashboard/server.py`

**功能**:
- 实时显示申请进度
- 统计数据展示
- 截图查看
- 远程控制（暂停/继续/停止）

**访问地址**: `http://127.0.0.1:8000`

---

### 6. 通知模块 (`src/telegram/`)

**文件**: `src/telegram/telegram_manager.py`

**功能**:
- 错误通知
- 每日申请报告
- 运行状态更新

---

## 配置文件说明

### 1. 环境变量 (`.env`)

```env
# 账号配置
linkedin_email="your_email@example.com"
linkedin_password="your_password"
indeed_email="your_indeed_email@example.com"

# LLM 配置
llm_api_key="your_api_key"
llm_proxy="http://proxy:port"  # 可选

# Telegram 通知（可选）
tg_token="your_bot_token"
tg_chat_id="@your_chat"
tg_err_topic_id="123"
tg_report_topic_id="456"
```

### 2. 应用配置 (`config/app_config.py`)

**关键配置项**:
| 配置项 | 类型 | 说明 |
|--------|------|------|
| `JOB_SITE` | str | 职位平台：`linkedin` 或 `indeed` |
| `MAX_APPLIES_NUM` | int | 最大申请数量 |
| `HEADLESS_MODE` | bool | 无头模式运行 |
| `TEST_MODE` | bool | 测试模式（不提交申请） |
| `MONKEY_MODE` | bool | 猴子模式（不筛选，全部申请） |
| `LLM_MODEL_TYPE` | str | LLM 提供商 |
| `RESUME_STYLE` | str | 简历样式 |

### 3. 搜索配置 (`config/search_config.yaml`)

```yaml
positions:          # 搜索关键词（必填）
  - Software Engineer
  - Backend Developer

remote: true        # 远程职位
hybrid: false       # 混合办公
onsite: false       # 现场办公

experience_level:   # 经验级别
  entry: true
  mid_senior_level: true

locations:          # 地点
  - China
  - Remote
```

---

## 运行方式

### 基本运行

```bash
# 进入项目目录
cd d:\openclaw-job-copilot\openclaw-job-copilot

# 运行主程序
uv run python main.py

# 运行仪表盘
uv run python dashboard.py

# 运行消息管理器
uv run python linkedin_messages.py

# 运行人脉搜索器
uv run python linkedin_connection_searcher.py
```

### 测试简历生成

```bash
uv run python src/resume_builder/resume_manager.py
```

---

## 项目架构

```
├── config/                # 配置文件
│   ├── app_config.py      # 应用配置
│   ├── search_config.yaml # 搜索配置
│   └── constants.py       # 常量定义
├── data/                  # 数据目录
│   ├── resumes/           # 简历文件
│   ├── output/            # 输出文件
│   └── debug/             # 调试文件
├── src/                   # 源代码
│   ├── job_manager/       # 职位管理
│   ├── llm/               # LLM 集成
│   ├── resume_builder/    # 简历生成
│   ├── dashboard/         # 仪表盘
│   ├── telegram/          # 通知模块
│   ├── pydantic_models/   # 数据模型
│   └── utils/             # 工具函数
├── tests/                 # 测试文件
├── main.py                # 主入口
└── dashboard.py           # 仪表盘入口
```

---

## 二开方向建议

### 1. 功能增强

#### 1.1 多平台扩展
- 添加 Glassdoor 支持
- 添加 Dice 支持
- 添加国内平台支持（BOSS直聘、智联招聘）

#### 1.2 AI 能力提升
- 智能职位匹配算法优化
- 简历质量评分系统
- 面试问题预测

#### 1.3 用户体验优化
- Web 界面重构（使用 React/Vue）
- 移动端适配
- 数据可视化增强

---

### 2. 架构改进

#### 2.1 微服务化
- 将各个模块拆分为独立服务
- 使用消息队列进行异步处理
- 支持分布式部署

#### 2.2 数据库集成
- 添加 PostgreSQL/MongoDB 持久化
- 职位数据仓库
- 用户行为分析

---

### 3. 安全与合规

#### 3.1 隐私保护
- 增强数据加密
- 用户数据脱敏
- 合规性检查

#### 3.2 反检测机制
- 更智能的浏览器指纹伪装
- 动态延迟策略
- 代理池管理

---

### 4. 高级功能

#### 4.1 自动面试准备
- 根据职位生成面试问题
- 模拟面试练习
- 面试反馈分析

#### 4.2 薪资预测
- 基于职位和经验的薪资估算
- 薪资谈判策略建议

#### 4.3 职业规划
- 技能缺口分析
- 学习路径建议
- 职位晋升预测

---

### 5. 开发建议

#### 5.1 代码规范
- 遵循项目的 `AGENTS.md` 规范
- 使用 Pydantic 进行数据验证
- 集中式日志管理

#### 5.2 测试策略
- 单元测试覆盖核心逻辑
- Mock 外部依赖
- 集成测试验证流程

#### 5.3 CI/CD
- GitHub Actions 配置
- 自动化测试
- Docker 容器化

---

## 常见问题

### Q1: 如何添加新的简历样式？

1. 在 `src/resume_builder/resume_style/` 创建新的 CSS 文件
2. 在 `src/resume_builder/style_manager.py` 中注册样式
3. 在 `src/resume_builder/template_base.py` 中添加模板逻辑

### Q2: 如何支持新的 LLM 提供商？

1. 在 `src/llm/llm_manager.py` 中添加新的提供商类型
2. 实现对应的 API 调用逻辑
3. 更新配置文件中的选项

### Q3: 如何调试申请失败的职位？

1. 开启 `DEBUG_MODE = True`
2. 查看 `data/debug/` 目录下的截图和 HTML
3. 使用 Playwright Trace Viewer 分析

---

## 贡献指南

欢迎提交 PR！请遵循以下步骤：

1. Fork 项目
2. 创建功能分支
3. 实现功能
4. 运行测试：`uv run pytest`
5. 提交 PR

---

## 许可证

MIT License - 详见 [LICENSE](LICENSE)
