// utils/storage.js - 存储管理模块

const StorageManager = {
  // 默认配置
  defaultConfig: {
    // 搜索配置
    keywords: '',
    city: '',
    salary: '',
    experience: '',
    education: '',
    jobType: '',

    // 投递配置
    maxApply: 20,
    interval: 30,
    threshold: 70,
    autoGreet: true,
    smartFilter: true,

    // 打招呼模板
    greetTemplate: '您好，我对贵公司的{position}职位很感兴趣，我有{experience}年相关经验，期待有机会进一步沟通。',

    // LLM 配置
    llmApiKey: '',
    llmModel: 'gemini-3.1-flash-lite',
    llmProvider: 'gemini',

    // 简历
    resumeText: '',

    // 黑名单
    companyBlacklist: [],
    titleBlacklist: [],

    // 高级设置
    randomDelay: true,
    minDelay: 20,
    maxDelay: 60,
    autoScroll: true,
    debugMode: false
  },

  // 获取配置
  async getConfig() {
    try {
      const result = await chrome.storage.sync.get(this.defaultConfig);
      return { ...this.defaultConfig, ...result };
    } catch (error) {
      console.error('获取配置失败:', error);
      return this.defaultConfig;
    }
  },

  // 保存配置
  async saveConfig(config) {
    try {
      await chrome.storage.sync.set(config);
      return true;
    } catch (error) {
      console.error('保存配置失败:', error);
      return false;
    }
  },

  // 获取投递记录
  async getApplyRecords() {
    try {
      const result = await chrome.storage.local.get('applyRecords');
      return result.applyRecords || [];
    } catch (error) {
      console.error('获取投递记录失败:', error);
      return [];
    }
  },

  // 保存投递记录
  async saveApplyRecord(record) {
    try {
      const records = await this.getApplyRecords();
      records.push({
        ...record,
        appliedAt: new Date().toISOString()
      });
      await chrome.storage.local.set({ applyRecords: records });
      return true;
    } catch (error) {
      console.error('保存投递记录失败:', error);
      return false;
    }
  },

  // 获取今日投递数
  async getTodayCount() {
    const records = await this.getApplyRecords();
    const today = new Date().toDateString();
    return records.filter(r => new Date(r.appliedAt).toDateString() === today).length;
  },

  // 获取统计数据
  async getStats() {
    const records = await this.getApplyRecords();
    const today = new Date().toDateString();

    return {
      total: records.length,
      today: records.filter(r => new Date(r.appliedAt).toDateString() === today).length,
      success: records.filter(r => r.status === 'success').length,
      failed: records.filter(r => r.status === 'failed').length
    };
  },

  // 清除所有数据
  async clearAll() {
    try {
      await chrome.storage.sync.clear();
      await chrome.storage.local.clear();
      return true;
    } catch (error) {
      console.error('清除数据失败:', error);
      return false;
    }
  },

  // 导出数据
  async exportData() {
    const config = await this.getConfig();
    const records = await this.getApplyRecords();

    return {
      config,
      records,
      exportedAt: new Date().toISOString()
    };
  },

  // 导入数据
  async importData(data) {
    try {
      if (data.config) {
        await this.saveConfig(data.config);
      }
      if (data.records) {
        await chrome.storage.local.set({ applyRecords: data.records });
      }
      return true;
    } catch (error) {
      console.error('导入数据失败:', error);
      return false;
    }
  }
};

// 导出全局对象
window.StorageManager = StorageManager;
