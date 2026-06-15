// utils/helpers.js - 工具函数模块

const Helpers = {
  // 延迟函数
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // 随机延迟
  randomSleep(min, max) {
    const delay = Math.random() * (max - min) + min;
    return this.sleep(delay);
  },

  // 等待元素出现
  waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (element) {
          observer.disconnect();
          resolve(element);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`等待元素超时: ${selector}`));
      }, timeout);
    });
  },

  // 等待元素消失
  waitForElementGone(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (!element) {
        resolve();
        return;
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (!element) {
          observer.disconnect();
          resolve();
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`等待元素消失超时: ${selector}`));
      }, timeout);
    });
  },

  // 生成唯一ID
  generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  // 城市名称转代码
  cityToCode: {
    '北京': '101010100',
    '上海': '101020100',
    '广州': '101280100',
    '深圳': '101280600',
    '杭州': '101210100',
    '成都': '101270100',
    '武汉': '101200100',
    '南京': '101190100',
    '西安': '101110100',
    '重庆': '101040100',
    '天津': '101030100',
    '苏州': '101190400',
    '郑州': '101180100',
    '长沙': '101250100',
    '东莞': '101281600',
    '沈阳': '101070100',
    '青岛': '101120200',
    '合肥': '101220100',
    '佛山': '101280800',
    '宁波': '101210400'
  },

  getCityCode(cityName) {
    return this.cityToCode[cityName] || '';
  },

  // 解析薪资
  parseSalary(salaryStr) {
    if (!salaryStr) return { min: 0, max: 0, avg: 0 };

    // 匹配 "10-20K" "10-20K·14薪" "面议" 等格式
    const match = salaryStr.match(/(\d+)-(\d+)K/);
    if (match) {
      const min = parseInt(match[1]);
      const max = parseInt(match[2]);
      return { min, max, avg: (min + max) / 2 };
    }

    // 匹配 "20K以上" 格式
    const match2 = salaryStr.match(/(\d+)K以上/);
    if (match2) {
      const min = parseInt(match2[1]);
      return { min, max: min * 1.5, avg: min * 1.25 };
    }

    return { min: 0, max: 0, avg: 0 };
  },

  // 解析工作经验
  parseExperience(expStr) {
    if (!expStr) return { min: 0, max: 0 };

    // 匹配 "3-5年" "1年以下" "5年以上" 等格式
    const match = expStr.match(/(\d+)-(\d+)年/);
    if (match) {
      return { min: parseInt(match[1]), max: parseInt(match[2]) };
    }

    const match2 = expStr.match(/(\d+)年以上/);
    if (match2) {
      return { min: parseInt(match2[1]), max: 99 };
    }

    const match3 = expStr.match(/(\d+)年以下/);
    if (match3) {
      return { min: 0, max: parseInt(match3[1]) };
    }

    return { min: 0, max: 0 };
  },

  // 格式化日期
  formatDate(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  },

  // 截断文本
  truncate(text, maxLength = 100) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  },

  // 模拟人类输入
  async humanType(element, text, minDelay = 30, maxDelay = 100) {
    element.focus();
    element.value = '';

    for (const char of text) {
      element.value += char;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      await this.randomSleep(minDelay, maxDelay);
    }

    element.dispatchEvent(new Event('change', { bubbles: true }));
  },

  // 模拟人类点击
  async humanClick(element) {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2 + (Math.random() - 0.5) * 10;
    const y = rect.top + rect.height / 2 + (Math.random() - 0.5) * 10;

    // 鼠标移动
    document.elementFromPoint(x, y)?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await this.sleep(50 + Math.random() * 100);

    // 鼠标按下
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await this.sleep(50 + Math.random() * 50);

    // 鼠标释放
    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  },

  // 滚动到元素
  async scrollToElement(element, offset = -100) {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await this.sleep(500);
  },

  // 检查是否在黑名单中
  isInBlacklist(text, blacklist) {
    if (!blacklist || blacklist.length === 0) return false;
    const lowerText = text.toLowerCase();
    return blacklist.some(item => lowerText.includes(item.toLowerCase()));
  },

  // 日志
  log(message, level = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = '[BOSS助手]';

    switch (level) {
      case 'error':
        console.error(`${timestamp} ${prefix} ❌`, message);
        break;
      case 'warning':
        console.warn(`${timestamp} ${prefix} ⚠️`, message);
        break;
      case 'success':
        console.log(`${timestamp} ${prefix} ✅`, message);
        break;
      default:
        console.log(`${timestamp} ${prefix} ℹ️`, message);
    }
  },

  // 发送消息到 popup
  sendToPopup(type, data) {
    try {
      chrome.runtime.sendMessage({ type, ...data });
    } catch (error) {
      // popup 可能未打开，忽略错误
    }
  },

  // 显示桌面通知
  showNotification(title, message, type = 'basic') {
    try {
      chrome.notifications.create({
        type,
        iconUrl: 'assets/icons/icon128.png',
        title,
        message
      });
    } catch (error) {
      console.error('显示通知失败:', error);
    }
  }
};

// 导出全局对象
window.Helpers = Helpers;
