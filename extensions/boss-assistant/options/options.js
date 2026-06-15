// options/options.js - 设置页面脚本

document.addEventListener('DOMContentLoaded', async () => {
  // 加载配置
  await loadConfig();

  // 绑定标签切换
  bindTabs();

  // 绑定事件
  bindEvents();

  // 绑定阈值滑块
  bindThresholdSlider();
});

// 加载配置
async function loadConfig() {
  const config = await chrome.storage.sync.get({
    keywords: '',
    city: '',
    salary: '',
    experience: '',
    keywordsInclude: '',
    companyBlacklist: '',
    titleBlacklist: '',
    maxApply: 20,
    interval: 30,
    threshold: 70,
    autoGreet: true,
    greetTemplate: '您好，我对贵公司的{position}职位很感兴趣，我有{experience}年相关经验，期待有机会进一步沟通。',
    smartFilter: true,
    llmProvider: 'gemini',
    llmApiKey: '',
    llmModel: 'gemini-3.1-flash-lite',
    resumeText: '',
    resumeName: '',
    resumeExperience: '',
    resumeSkills: '',
    randomDelay: true,
    minDelay: 20,
    maxDelay: 60,
    debugMode: false
  });

  // 填充表单
  Object.keys(config).forEach(key => {
    const element = document.getElementById(key);
    if (element) {
      if (element.type === 'checkbox') {
        element.checked = config[key];
      } else {
        element.value = config[key];
      }
    }
  });

  // 更新阈值显示
  document.getElementById('thresholdValue').textContent = config.threshold + '%';
}

// 保存配置
async function saveConfig() {
  const config = {
    keywords: document.getElementById('keywords')?.value || '',
    city: document.getElementById('city')?.value || '',
    salary: document.getElementById('salary')?.value || '',
    experience: document.getElementById('experience')?.value || '',
    keywordsInclude: document.getElementById('keywordsInclude')?.value || '',
    companyBlacklist: document.getElementById('companyBlacklist')?.value || '',
    titleBlacklist: document.getElementById('titleBlacklist')?.value || '',
    maxApply: parseInt(document.getElementById('maxApply')?.value) || 20,
    interval: parseInt(document.getElementById('interval')?.value) || 30,
    threshold: parseInt(document.getElementById('threshold')?.value) || 70,
    autoGreet: document.getElementById('autoGreet')?.checked ?? true,
    greetTemplate: document.getElementById('greetTemplate')?.value || '',
    smartFilter: document.getElementById('smartFilter')?.checked ?? true,
    llmProvider: document.getElementById('llmProvider')?.value || 'gemini',
    llmApiKey: document.getElementById('llmApiKey')?.value || '',
    llmModel: document.getElementById('llmModel')?.value || 'gemini-3.1-flash-lite',
    resumeText: document.getElementById('resumeText')?.value || '',
    resumeName: document.getElementById('resumeName')?.value || '',
    resumeExperience: document.getElementById('resumeExperience')?.value || '',
    resumeSkills: document.getElementById('resumeSkills')?.value || '',
    randomDelay: document.getElementById('randomDelay')?.checked ?? true,
    minDelay: parseInt(document.getElementById('minDelay')?.value) || 20,
    maxDelay: parseInt(document.getElementById('maxDelay')?.value) || 60,
    debugMode: document.getElementById('debugMode')?.checked ?? false
  };

  await chrome.storage.sync.set(config);
  showToast('设置已保存', 'success');
}

// 绑定标签切换
function bindTabs() {
  const tabs = document.querySelectorAll('.tab');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById(targetId)?.classList.add('active');
    });
  });
}

// 绑定事件
function bindEvents() {
  // 保存按钮
  document.getElementById('btnSave')?.addEventListener('click', saveConfig);

  // 导出数据
  document.getElementById('btnExport')?.addEventListener('click', async () => {
    const result = await chrome.runtime.sendMessage({ type: 'exportData' });
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `boss_assistant_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();

    URL.revokeObjectURL(url);
    showToast('数据已导出', 'success');
  });

  // 导入数据
  document.getElementById('btnImport')?.addEventListener('click', () => {
    document.getElementById('importFile')?.click();
  });

  document.getElementById('importFile')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const result = await chrome.runtime.sendMessage({ type: 'importData', data });

      if (result.success) {
        showToast('数据已导入', 'success');
        await loadConfig();
      } else {
        showToast('导入失败: ' + result.error, 'error');
      }
    } catch (error) {
      showToast('导入失败: 文件格式错误', 'error');
    }

    e.target.value = '';
  });

  // 清空数据
  document.getElementById('btnClear')?.addEventListener('click', async () => {
    if (!confirm('确定要清空所有数据吗？此操作不可恢复！')) {
      return;
    }

    await chrome.storage.sync.clear();
    await chrome.storage.local.clear();

    showToast('数据已清空', 'success');
    await loadConfig();
  });

  // LLM 提供商切换
  document.getElementById('llmProvider')?.addEventListener('change', (e) => {
    const provider = e.target.value;
    const modelSelect = document.getElementById('llmModel');

    // 更新模型选项
    const models = {
      gemini: [
        { value: 'gemini-3.1-flash-lite', text: 'Gemini 3.1 Flash Lite' },
        { value: 'gemini-3.1-flash', text: 'Gemini 3.1 Flash' }
      ],
      openai: [
        { value: 'gpt-4o-mini', text: 'GPT-4o Mini' },
        { value: 'gpt-4o', text: 'GPT-4o' }
      ],
      deepseek: [
        { value: 'deepseek-chat', text: 'DeepSeek Chat' }
      ]
    };

    modelSelect.innerHTML = models[provider]?.map(m =>
      `<option value="${m.value}">${m.text}</option>`
    ).join('') || '';
  });
}

// 绑定阈值滑块
function bindThresholdSlider() {
  const slider = document.getElementById('threshold');
  const value = document.getElementById('thresholdValue');

  slider?.addEventListener('input', () => {
    value.textContent = slider.value + '%';
  });
}

// 显示 Toast
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show ' + type;

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}
