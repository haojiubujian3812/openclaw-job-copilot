// content/content.js - 主控制脚本

(function() {
  'use strict';

  // ==================== 状态管理 ====================
  const App = {
    initialized: false,
    panelVisible: true,

    // 初始化
    async init() {
      if (this.initialized) return;

      // 检查是否在 BOSS 直聘页面
      if (!window.location.hostname.includes('zhipin.com')) {
        console.log('[BOSS助手] 非 BOSS 直聘页面，跳过初始化');
        return;
      }

      Helpers.log('BOSS直聘助手正在初始化...', 'info');

      // 加载配置
      const config = await StorageManager.getConfig();

      // 注入 UI
      this.injectUI(config);

      // 绑定事件
      this.bindEvents(config);

      this.initialized = true;
      Helpers.log('BOSS直聘助手初始化完成', 'success');
    },

    // 注入 UI
    injectUI(config) {
      // 检查是否已存在
      if (document.getElementById('boss-assistant-panel')) {
        return;
      }

      const panel = document.createElement('div');
      panel.id = 'boss-assistant-panel';
      panel.innerHTML = `
        <div class="ba-header">
          <span class="ba-title">🎯 BOSS助手</span>
          <div class="ba-controls">
            <button id="ba-minimize" title="最小ize">−</button>
            <button id="ba-close" title="关闭">×</button>
          </div>
        </div>
        <div class="ba-body">
          <div class="ba-stats">
            <div class="ba-stat">
              <span class="ba-stat-label">已投递</span>
              <span class="ba-stat-value" id="ba-applied">0</span>
            </div>
            <div class="ba-stat">
              <span class="ba-stat-label">失败</span>
              <span class="ba-stat-value" id="ba-failed">0</span>
            </div>
            <div class="ba-stat">
              <span class="ba-stat-label">剩余</span>
              <span class="ba-stat-value" id="ba-remaining">${config.maxApply || 20}</span>
            </div>
          </div>
          <div class="ba-progress">
            <div class="ba-progress-bar" id="ba-progress-bar"></div>
          </div>
          <div class="ba-current-job" id="ba-current-job">
            点击"开始投递"启动任务
          </div>
          <div class="ba-config">
            <div class="ba-config-row">
              <label>最大投递数</label>
              <input type="number" id="ba-max-apply" value="${config.maxApply || 20}" min="1" max="150">
            </div>
            <div class="ba-config-row">
              <label>投递间隔(秒)</label>
              <input type="number" id="ba-interval" value="${config.interval || 30}" min="10" max="300">
            </div>
            <div class="ba-config-row">
              <label>匹配阈值(%)</label>
              <input type="number" id="ba-threshold" value="${config.threshold || 70}" min="50" max="100">
            </div>
          </div>
          <div class="ba-options">
            <label class="ba-checkbox">
              <input type="checkbox" id="ba-auto-greet" ${config.autoGreet ? 'checked' : ''}>
              自动打招呼
            </label>
            <label class="ba-checkbox">
              <input type="checkbox" id="ba-smart-filter" ${config.smartFilter ? 'checked' : ''}>
              AI智能筛选
            </label>
          </div>
          <div class="ba-actions">
            <button id="ba-start" class="ba-btn ba-btn-primary">🚀 开始投递</button>
            <button id="ba-pause" class="ba-btn ba-btn-warning" disabled>⏸️ 暂停</button>
            <button id="ba-stop" class="ba-btn ba-btn-danger" disabled>⏹️ 停止</button>
          </div>
          <div class="ba-footer">
            <button id="ba-records" class="ba-btn-link">📋 投递记录</button>
            <button id="ba-settings" class="ba-btn-link">⚙️ 设置</button>
          </div>
        </div>
      `;

      document.body.appendChild(panel);
    },

    // 绑定事件
    bindEvents(config) {
      // 最小化
      document.getElementById('ba-minimize')?.addEventListener('click', () => {
        const panel = document.getElementById('boss-assistant-panel');
        panel?.classList.toggle('ba-minimized');
      });

      // 关闭
      document.getElementById('ba-close')?.addEventListener('click', () => {
        const panel = document.getElementById('boss-assistant-panel');
        if (panel) panel.style.display = 'none';
      });

      // 开始投递
      document.getElementById('ba-start')?.addEventListener('click', async () => {
        const config = await this.getUIConfig();
        AutoApply.start(config);
      });

      // 暂停/继续
      document.getElementById('ba-pause')?.addEventListener('click', () => {
        AutoApply.togglePause();
      });

      // 停止
      document.getElementById('ba-stop')?.addEventListener('click', () => {
        AutoApply.stop();
      });

      // 投递记录
      document.getElementById('ba-records')?.addEventListener('click', () => {
        this.showRecordsModal();
      });

      // 设置
      document.getElementById('ba-settings')?.addEventListener('click', () => {
        chrome.runtime.sendMessage({ type: 'openOptions' });
      });

      // 配置变更时保存
      const configInputs = ['ba-max-apply', 'ba-interval', 'ba-threshold', 'ba-auto-greet', 'ba-smart-filter'];
      configInputs.forEach(id => {
        document.getElementById(id)?.addEventListener('change', async () => {
          const config = await this.getUIConfig();
          await StorageManager.saveConfig(config);
        });
      });

      // 监听来自 popup 的消息
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        this.handleMessage(message, sender, sendResponse);
      });
    },

    // 获取 UI 配置
    async getUIConfig() {
      const baseConfig = await StorageManager.getConfig();

      return {
        ...baseConfig,
        maxApply: parseInt(document.getElementById('ba-max-apply')?.value) || baseConfig.maxApply,
        interval: parseInt(document.getElementById('ba-interval')?.value) || baseConfig.interval,
        threshold: parseInt(document.getElementById('ba-threshold')?.value) || baseConfig.threshold,
        autoGreet: document.getElementById('ba-auto-greet')?.checked ?? baseConfig.autoGreet,
        smartFilter: document.getElementById('ba-smart-filter')?.checked ?? baseConfig.smartFilter
      };
    },

    // 处理消息
    handleMessage(message, sender, sendResponse) {
      switch (message.type) {
        case 'getStatus':
          sendResponse({
            isRunning: AutoApply.state.isRunning,
            isPaused: AutoApply.state.isPaused,
            appliedCount: AutoApply.state.appliedCount,
            failedCount: AutoApply.state.failedCount,
            currentJob: AutoApply.state.currentJob
          });
          break;

        case 'start':
          AutoApply.start(message.config);
          sendResponse({ success: true });
          break;

        case 'pause':
          AutoApply.togglePause();
          sendResponse({ success: true });
          break;

        case 'stop':
          AutoApply.stop();
          sendResponse({ success: true });
          break;

        case 'getConfig':
          this.getUIConfig().then(config => sendResponse(config));
          return true; // 异步响应

        default:
          sendResponse({ error: 'Unknown message type' });
      }
    },

    // 显示投递记录弹窗
    async showRecordsModal() {
      const records = await StorageManager.getApplyRecords();

      // 创建弹窗
      let modal = document.getElementById('ba-records-modal');
      if (modal) {
        modal.remove();
      }

      modal = document.createElement('div');
      modal.id = 'ba-records-modal';
      modal.innerHTML = `
        <div class="ba-modal-content">
          <div class="ba-modal-header">
            <h3>📋 投递记录</h3>
            <button class="ba-modal-close">×</button>
          </div>
          <div class="ba-modal-body">
            <div class="ba-records-stats">
              <span>总计: ${records.length} 条</span>
              <button id="ba-export-csv" class="ba-btn-small">导出CSV</button>
              <button id="ba-clear-records" class="ba-btn-small ba-btn-danger">清空记录</button>
            </div>
            <div class="ba-records-list">
              ${records.length === 0 ? '<p class="ba-empty">暂无投递记录</p>' :
                records.slice(-50).reverse().map(r => `
                  <div class="ba-record-item">
                    <div class="ba-record-title">${r.title}</div>
                    <div class="ba-record-company">${r.company}</div>
                    <div class="ba-record-meta">
                      <span>${r.salary}</span>
                      <span>${r.appliedAt ? new Date(r.appliedAt).toLocaleString() : ''}</span>
                    </div>
                  </div>
                `).join('')
              }
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      // 绑定事件
      modal.querySelector('.ba-modal-close')?.addEventListener('click', () => modal.remove());
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });

      // 导出 CSV
      document.getElementById('ba-export-csv')?.addEventListener('click', () => {
        this.exportRecordsToCSV(records);
      });

      // 清空记录
      document.getElementById('ba-clear-records')?.addEventListener('click', async () => {
        if (confirm('确定要清空所有投递记录吗？')) {
          await chrome.storage.local.set({ applyRecords: [] });
          modal.remove();
          Helpers.log('已清空投递记录', 'info');
        }
      });
    },

    // 导出记录到 CSV
    exportRecordsToCSV(records) {
      const headers = ['职位名称', '公司名称', '薪资', '地点', '经验', '学历', '投递时间', '状态'];
      const rows = records.map(r => [
        r.title,
        r.company,
        r.salary,
        r.location,
        r.experience,
        r.education,
        r.appliedAt ? new Date(r.appliedAt).toLocaleString() : '',
        r.status
      ]);

      const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `boss_apply_records_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();

      URL.revokeObjectURL(url);
      Helpers.log('投递记录已导出', 'success');
    }
  };

  // ==================== 初始化 ====================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
  } else {
    App.init();
  }

})();
