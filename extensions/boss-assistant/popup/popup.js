// popup/popup.js - 弹窗脚本

document.addEventListener('DOMContentLoaded', async () => {
  // 加载统计数据
  await loadStats();

  // 加载最近投递
  await loadRecentRecords();

  // 绑定事件
  bindEvents();

  // 检查当前状态
  await checkCurrentStatus();
});

// 加载统计数据
async function loadStats() {
  const result = await chrome.storage.local.get('applyRecords');
  const records = result.applyRecords || [];
  const today = new Date().toDateString();

  const todayCount = records.filter(r => new Date(r.appliedAt).toDateString() === today).length;
  const totalCount = records.length;
  const successCount = records.filter(r => r.status === 'success').length;
  const successRate = totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 0;

  document.getElementById('todayCount').textContent = todayCount;
  document.getElementById('totalCount').textContent = totalCount;
  document.getElementById('successRate').textContent = successRate + '%';
}

// 加载最近投递记录
async function loadRecentRecords() {
  const result = await chrome.storage.local.get('applyRecords');
  const records = result.applyRecords || [];
  const recentList = document.getElementById('recentList');

  if (records.length === 0) {
    recentList.innerHTML = '<p class="empty">暂无投递记录</p>';
    return;
  }

  const recentRecords = records.slice(-10).reverse();
  recentList.innerHTML = recentRecords.map(r => `
    <div class="recent-item">
      <div class="recent-item-info">
        <div class="recent-item-title">${r.title}</div>
        <div class="recent-item-company">${r.company}</div>
      </div>
      <div class="recent-item-time">${formatTime(r.appliedAt)}</div>
    </div>
  `).join('');
}

// 格式化时间
function formatTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
  return date.toLocaleDateString();
}

// 绑定事件
function bindEvents() {
  // 打开 BOSS 直聘
  document.getElementById('btnOpenBoss').addEventListener('click', () => {
    chrome.tabs.create({
      url: 'https://www.zhipin.com/web/geek/job'
    });
  });

  // 打开设置
  document.getElementById('btnOpenOptions').addEventListener('click', () => {
    chrome.tabs.create({
      url: 'options/options.html'
    });
  });

  // 开始投递
  document.getElementById('btnStart').addEventListener('click', async () => {
    // 检查是否已配置
    const config = await chrome.storage.sync.get(['llmApiKey', 'resumeText']);

    if (!config.llmApiKey) {
      alert('请先在设置页面配置 LLM API Key');
      chrome.tabs.create({ url: 'options/options.html' });
      return;
    }

    // 打开 BOSS 直聘并开始投递
    const tabs = await chrome.tabs.query({ url: 'https://www.zhipin.com/*' });

    if (tabs.length > 0) {
      // 切换到已打开的 BOSS 直聘标签
      chrome.tabs.update(tabs[0].id, { active: true });
      chrome.tabs.reload(tabs[0].id);
    } else {
      // 打开新标签
      chrome.tabs.create({
        url: 'https://www.zhipin.com/web/geek/job'
      });
    }

    window.close();
  });

  // 帮助链接
  document.getElementById('linkHelp').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({
      url: 'https://github.com/your-repo/boss-assistant#readme'
    });
  });

  // 反馈链接
  document.getElementById('linkFeedback').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({
      url: 'https://github.com/your-repo/boss-assistant/issues'
    });
  });
}

// 检查当前状态
async function checkCurrentStatus() {
  const tabs = await chrome.tabs.query({ url: 'https://www.zhipin.com/*' });

  if (tabs.length === 0) {
    updateStatus('idle', '等待开始');
    return;
  }

  try {
    const response = await chrome.tabs.sendMessage(tabs[0].id, { type: 'getStatus' });

    if (response && response.isRunning) {
      if (response.isPaused) {
        updateStatus('paused', '已暂停');
      } else {
        updateStatus('running', `正在投递: ${response.currentJob?.title || '...'}`);
      }
    } else {
      updateStatus('idle', '等待开始');
    }
  } catch (error) {
    updateStatus('idle', '等待开始');
  }
}

// 更新状态显示
function updateStatus(status, text) {
  const statusEl = document.getElementById('currentStatus');
  const iconEl = statusEl.querySelector('.status-icon');
  const textEl = statusEl.querySelector('.status-text');

  statusEl.className = 'current-status';

  switch (status) {
    case 'running':
      statusEl.classList.add('running');
      iconEl.textContent = '🚀';
      break;
    case 'paused':
      iconEl.textContent = '⏸️';
      break;
    default:
      iconEl.textContent = '⏸️';
  }

  textEl.textContent = text;
}
