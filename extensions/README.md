# BOSS 直聘助手插件 - 整合开发指南

## 项目概述

本项目整合了三个来源的代码，实现 BOSS 直聘智能投递功能：

| 目录 | 来源 | 技术栈 | 特点 |
|------|------|--------|------|
| `boss-assistant/` | 自研 | 原生 JS | AI 智能筛选、LLM 集成 |
| `boss_batch_push/` | [GitCode](https://gitcode.com/gh_mirrors/bo/boss_batch_push) | 油猴脚本 | 批量投递、词云分析 |
| `boss-auto-delivery/` | [Gitee](https://gitee.com/luqian/boss) | React + TS | Chrome 插件、CSV 导出 |

---

## 目录结构

```
extensions/
├── boss-assistant/          # 自研插件（AI 增强版）
│   ├── manifest.json        # 插件配置
│   ├── background/          # 后台服务
│   ├── content/             # 内容脚本
│   ├── popup/               # 弹窗界面
│   ├── options/             # 设置页面
│   └── utils/               # 工具函数
│
├── boss_batch_push/         # 油猴脚本（参考）
│   └── src/
│       └── oop-self-req-main.js  # 核心投递逻辑
│
└── boss-auto-delivery/      # React 插件（参考）
    ├── src/
    │   ├── background/      # 后台服务
    │   ├── content/         # 内容脚本
    │   ├── popup/           # 弹窗界面
    │   └── utils/           # 工具函数
    └── manifest.json
```

---

## 快速开始

### 方式一：使用自研插件（推荐）

1. **安装插件**
   ```bash
   # 打开 Chrome
   # 访问 chrome://extensions/
   # 开启"开发者模式"
   # 点击"加载已解压的扩展程序"
   # 选择 extensions/boss-assistant 目录
   ```

2. **配置 API Key**
   - 点击插件图标 → 设置
   - 选择 LLM 提供商（推荐 Gemini）
   - 输入 API Key

3. **开始使用**
   - 访问 https://www.zhipin.com
   - 页面右侧会出现浮动面板
   - 点击"开始投递"

### 方式二：使用油猴脚本

1. **安装 Tampermonkey**
   - Chrome 应用商店搜索 "Tampermonkey"
   - 安装扩展

2. **导入脚本**
   ```bash
   # 打开 boss_batch_push/src/oop-self-req-main.js
   # 复制全部内容
   # 在 Tampermonkey 中创建新脚本
   # 粘贴并保存
   ```

3. **使用**
   - 访问 BOSS 直聘
   - 页面左侧会出现控制面板

### 方式三：使用 React 插件

1. **构建插件**
   ```bash
   cd extensions/boss-auto-delivery
   npm install
   npm run build
   ```

2. **安装**
   - 在 Chrome 中加载 `dist` 目录

---

## 功能对比

| 功能 | boss-assistant | boss_batch_push | boss-auto-delivery |
|------|---------------|-----------------|---------------------|
| 自动投递 | ✅ | ✅ | ✅ |
| AI 筛选 | ✅ | ❌ | ❌ |
| 智能打招呼 | ✅ | ✅ | ✅ |
| 词云分析 | ❌ | ✅ | ❌ |
| CSV 导出 | ✅ | ❌ | ✅ |
| 黑名单过滤 | ✅ | ✅ | ✅ |
| 投递记录 | ✅ | ❌ | ✅ |
| 多平台支持 | ❌ | ❌ | ❌ |

---

## 代码整合方案

### 方案一：合并到主项目

将插件投递记录同步到主项目的 Dashboard：

```javascript
// 在 content/auto_apply.js 中添加
async function syncToMainApp(record) {
  try {
    await fetch('http://127.0.0.1:8000/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...record,
        source: 'boss_assistant_extension'
      })
    });
  } catch (error) {
    console.error('同步失败:', error);
  }
}
```

### 方案二：共享配置

插件和主项目共享 LLM 配置：

```javascript
// 从主项目获取配置
async function loadConfigFromMainApp() {
  try {
    const response = await fetch('http://127.0.0.1:8000/api/config');
    const config = await response.json();
    await chrome.storage.sync.set(config);
  } catch (error) {
    console.log('使用本地配置');
  }
}
```

### 方案三：统一投递接口

创建统一的投递服务：

```python
# 在主项目中添加
# src/job_manager/boss_zhipin/extension_bridge.py

from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class ExtensionJobRecord(BaseModel):
    id: str
    title: str
    company: str
    salary: str
    location: Optional[str] = None
    url: str
    status: str
    source: str = "extension"

@router.post("/api/jobs")
async def receive_job_record(record: ExtensionJobRecord):
    """接收来自插件的投递记录"""
    # 保存到数据库或文件
    save_job_record(record)
    return {"success": True}

@router.get("/api/config")
async def get_shared_config():
    """返回共享配置"""
    return {
        "llmApiKey": get_llm_api_key(),
        "llmModel": get_llm_model(),
        "threshold": get_threshold()
    }
```

---

## 核心代码参考

### 1. 投递按钮识别（来自 boss_batch_push）

```javascript
// 查找投递按钮
function findApplyButton() {
  const selectors = [
    '.btn-greet',
    '.btn-startchat',
    '.op-btn.op-btn-chat',
    'button[class*="chat"]'
  ];

  for (const selector of selectors) {
    const btn = document.querySelector(selector);
    if (btn && !btn.disabled) {
      return btn;
    }
  }
  return null;
}
```

### 2. 职位卡片解析（来自 boss-auto-delivery）

```javascript
// 解析职位卡片
function parseJobCard(card) {
  return {
    id: card.getAttribute('data-job-id'),
    title: card.querySelector('.job-name')?.textContent?.trim(),
    company: card.querySelector('.company-name')?.textContent?.trim(),
    salary: card.querySelector('.salary')?.textContent?.trim(),
    url: card.querySelector('.job-card-left')?.href
  };
}
```

### 3. 滑块验证处理

```javascript
// 处理滑块验证
async function handleSliderCaptcha() {
  const slider = document.querySelector('.nc_iconfont.btn_slide');
  if (!slider) return false;

  const sliderBox = slider.getBoundingClientRect();
  const targetBox = document.querySelector('.nc_scale').getBoundingClientRect();

  const distance = targetBox.width - sliderBox.width;

  // 模拟滑动
  const mouseDown = new MouseEvent('mousedown', {
    bubbles: true,
    clientX: sliderBox.x,
    clientY: sliderBox.y
  });
  slider.dispatchEvent(mouseDown);

  // 分段滑动
  for (let i = 0; i < distance; i += 5) {
    const mouseMove = new MouseEvent('mousemove', {
      bubbles: true,
      clientX: sliderBox.x + i,
      clientY: sliderBox.y + Math.random() * 2
    });
    document.dispatchEvent(mouseMove);
    await sleep(10);
  }

  const mouseUp = new MouseEvent('mouseup', { bubbles: true });
  document.dispatchEvent(mouseUp);

  return true;
}
```

---

## 注意事项

### 1. 反检测策略

- 使用随机延迟（20-60秒）
- 模拟人类鼠标移动
- 避免固定操作模式
- 使用代理 IP 轮换

### 2. 频率限制

- 每日投递上限：100-150
- 两次投递间隔：30-60秒
- 每小时投递上限：20-30

### 3. 账号安全

- 不要使用新注册账号
- 保持正常浏览行为
- 定期手动登录

---

## 后续开发方向

### 1. 多平台支持

- [ ] 智联招聘
- [ ] 前程无忧
- [ ] 猎聘

### 2. AI 功能增强

- [ ] 简历优化建议
- [ ] 面试问题预测
- [ ] 薪资谈判建议

### 3. 数据分析

- [ ] 投递效果统计
- [ ] 职位趋势分析
- [ ] 技能需求词云

---

## 许可证

- `boss-assistant/` - MIT License
- `boss_batch_push/` - 参见原项目 LICENSE
- `boss-auto-delivery/` - 参见原项目 LICENSE
