// background/background.js - 后台服务

// 监听扩展安装
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // 首次安装，打开设置页面
    chrome.tabs.create({
      url: 'options/options.html'
    });
  }
});

// 监听来自 content script 和 popup 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'openOptions':
      chrome.tabs.create({
        url: 'options/options.html'
      });
      sendResponse({ success: true });
      break;

    case 'getStats':
      getStats().then(sendResponse);
      return true; // 异步响应

    case 'exportData':
      exportData().then(sendResponse);
      return true;

    case 'importData':
      importData(message.data).then(sendResponse);
      return true;

    default:
      sendResponse({ error: 'Unknown message type' });
  }
});

// 获取统计数据
async function getStats() {
  const result = await chrome.storage.local.get('applyRecords');
  const records = result.applyRecords || [];
  const today = new Date().toDateString();

  return {
    total: records.length,
    today: records.filter(r => new Date(r.appliedAt).toDateString() === today).length,
    success: records.filter(r => r.status === 'success').length,
    failed: records.filter(r => r.status === 'failed').length
  };
}

// 导出数据
async function exportData() {
  const config = await chrome.storage.sync.get(null);
  const localData = await chrome.storage.local.get(null);

  return {
    config,
    localData,
    exportedAt: new Date().toISOString()
  };
}

// 导入数据
async function importData(data) {
  try {
    if (data.config) {
      await chrome.storage.sync.set(data.config);
    }
    if (data.localData) {
      await chrome.storage.local.set(data.localData);
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 定时任务：每日提醒
chrome.alarms.create('dailyReminder', {
  periodInMinutes: 1440 // 每24小时
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailyReminder') {
    checkDailyStats();
  }
});

// 检查每日统计
async function checkDailyStats() {
  const stats = await getStats();

  if (stats.today < 10) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icons/icon128.png',
      title: 'BOSS直聘助手提醒',
      message: `今日已投递 ${stats.today} 份简历，继续加油！`,
      buttons: [
        { title: '开始投递' }
      ]
    });
  }
}

// 通知按钮点击
chrome.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  if (buttonIndex === 0) {
    // 打开 BOSS 直聘
    chrome.tabs.create({
      url: 'https://www.zhipin.com/web/geek/job'
    });
  }
});
