// content/auto_apply.js - 自动投递模块

const AutoApply = {
  // 状态
  state: {
    isRunning: false,
    isPaused: false,
    currentJob: null,
    appliedCount: 0,
    failedCount: 0,
    skippedCount: 0,
    jobs: [],
    config: {},
    abortController: null
  },

  // 开始自动投递
  async start(config) {
    if (this.state.isRunning) {
      Helpers.log('投递任务已在运行中', 'warning');
      return;
    }

    this.state.isRunning = true;
    this.state.isPaused = false;
    this.state.appliedCount = 0;
    this.state.failedCount = 0;
    this.state.skippedCount = 0;
    this.state.config = config;

    Helpers.log('开始自动投递任务', 'info');
    this.updateUI();

    try {
      // 1. 搜索职位
      Helpers.log('正在搜索职位...', 'info');
      let jobs = await JobSearch.getJobCards();

      if (!jobs || jobs.length === 0) {
        Helpers.log('未找到职位，尝试滚动加载更多...', 'warning');
        await JobSearch.loadMoreJobs(3);
        jobs = await JobSearch.getJobCards();
      }

      Helpers.log(`找到 ${jobs.length} 个职位`, 'info');

      // 2. 基础筛选
      jobs = JobSearch.filterJobs(jobs, config);
      Helpers.log(`基础筛选后剩余 ${jobs.length} 个职位`, 'info');

      // 3. AI 筛选（如果启用）
      if (config.smartFilter && config.llmApiKey) {
        jobs = await JobSearch.filterJobsWithAI(jobs, config);
        Helpers.log(`AI 筛选后剩余 ${jobs.length} 个职位`, 'info');
      }

      // 4. 限制投递数量
      const maxApply = config.maxApply || 20;
      jobs = jobs.slice(0, maxApply);
      this.state.jobs = jobs;

      Helpers.log(`准备投递 ${jobs.length} 个职位`, 'success');

      // 5. 开始投递
      for (const job of jobs) {
        if (!this.state.isRunning) {
          Helpers.log('投递任务已停止', 'warning');
          break;
        }

        // 暂停处理
        while (this.state.isPaused && this.state.isRunning) {
          await Helpers.sleep(1000);
        }

        if (!this.state.isRunning) break;

        this.state.currentJob = job;
        this.updateCurrentJobUI(job);

        try {
          const result = await this.applyToJob(job, config);

          if (result.success) {
            this.state.appliedCount++;
            Helpers.log(`✅ 投递成功: ${job.title} @ ${job.company}`, 'success');
          } else {
            this.state.skippedCount++;
            Helpers.log(`⏭️ 跳过: ${job.title} - ${result.reason}`, 'warning');
          }

        } catch (error) {
          this.state.failedCount++;
          Helpers.log(`❌ 投递失败: ${job.title} - ${error.message}`, 'error');
        }

        this.updateStatsUI();

        // 随机延迟
        if (config.randomDelay) {
          const delay = (config.minDelay || 20 + Math.random() * (config.maxDelay || 40)) * 1000;
          await Helpers.sleep(delay);
        } else {
          await Helpers.sleep(config.interval * 1000 || 30000);
        }
      }

      // 6. 完成通知
      Helpers.log(`🎉 投递任务完成！成功: ${this.state.appliedCount}, 失败: ${this.state.failedCount}, 跳过: ${this.state.skippedCount}`, 'success');
      Helpers.showNotification('投递完成', `成功投递 ${this.state.appliedCount} 个职位`);

    } catch (error) {
      Helpers.log(`❌ 投递任务出错: ${error.message}`, 'error');
    } finally {
      this.state.isRunning = false;
      this.state.currentJob = null;
      this.updateUI();
    }
  },

  // 投递单个职位
  async applyToJob(job, config) {
    Helpers.log(`正在投递: ${job.title} @ ${job.company}`, 'info');

    // 1. 检查是否已投递
    const records = await StorageManager.getApplyRecords();
    const alreadyApplied = records.some(r =>
      r.id === job.id || (r.company === job.company && r.title === job.title)
    );

    if (alreadyApplied) {
      return { success: false, reason: '已投递过' };
    }

    // 2. 点击职位卡片
    const jobCard = job.element;
    if (!jobCard) {
      throw new Error('找不到职位卡片元素');
    }

    await Helpers.scrollToElement(jobCard);
    await Helpers.humanClick(jobCard);
    await Helpers.sleep(1000 + Math.random() * 500);

    // 3. 等待职位详情加载
    try {
      await Helpers.waitForElement('.job-detail-box', 5000);
    } catch (e) {
      throw new Error('职位详情加载超时');
    }

    // 4. 查找投递按钮
    const applyBtn = await this.findApplyButton();

    if (!applyBtn) {
      throw new Error('未找到投递按钮');
    }

    // 5. 检查按钮状态
    const btnText = applyBtn.textContent?.trim() || '';

    if (btnText.includes('继续沟通') || btnText.includes('已沟通')) {
      return { success: false, reason: '已沟通过' };
    }

    if (btnText.includes('已投递')) {
      return { success: false, reason: '已投递' };
    }

    // 6. 点击投递按钮
    await Helpers.humanClick(applyBtn);
    await Helpers.sleep(500 + Math.random() * 300);

    // 7. 发送打招呼语（如果启用）
    if (config.autoGreet) {
      await this.sendGreeting(job, config);
    }

    // 8. 保存投递记录
    await StorageManager.saveApplyRecord({
      ...job,
      status: 'success',
      appliedAt: new Date().toISOString()
    });

    return { success: true };
  },

  // 查找投递按钮
  async findApplyButton() {
    const selectors = [
      '.btn-greet',
      '.btn-startchat',
      '.op-btn.op-btn-chat',
      'button[class*="chat"]',
      'a[class*="chat"]'
    ];

    for (const selector of selectors) {
      const btn = document.querySelector(selector);
      if (btn && !btn.disabled) {
        return btn;
      }
    }

    return null;
  },

  // 发送打招呼语
  async sendGreeting(job, config) {
    try {
      // 等待聊天框出现
      const chatInput = await Helpers.waitForElement('.chat-input, textarea[placeholder*="输入"], input[placeholder*="输入"]', 3000);

      if (!chatInput) {
        return;
      }

      // 生成打招呼语
      let greeting = config.greetTemplate || '您好，我对贵公司的{position}职位很感兴趣，期待有机会进一步沟通。';

      // 替换变量
      greeting = greeting
        .replace('{position}', job.title)
        .replace('{company}', job.company)
        .replace('{experience}', job.experience || '相关')
        .replace('{salary}', job.salary || '');

      // 如果启用 AI，生成更智能的打招呼语
      if (config.smartFilter && config.llmApiKey && config.resumeText) {
        try {
          const prompt = Prompts.generateGreeting(job, config.resumeText);
          const aiGreeting = await LLMClient.call(prompt, config);
          if (aiGreeting && aiGreeting.length > 10) {
            greeting = aiGreeting.trim();
          }
        } catch (error) {
          console.error('AI 生成打招呼语失败:', error);
        }
      }

      // 输入打招呼语
      await Helpers.humanType(chatInput, greeting, 20, 50);
      await Helpers.sleep(300);

      // 发送
      const sendBtn = document.querySelector('.btn-send, button[type="submit"], .send-btn');
      if (sendBtn && !sendBtn.disabled) {
        await Helpers.humanClick(sendBtn);
        await Helpers.sleep(500);
      }

    } catch (error) {
      console.error('发送打招呼语失败:', error);
    }
  },

  // 暂停/继续
  togglePause() {
    this.state.isPaused = !this.state.isPaused;
    const btn = document.getElementById('ba-pause');
    if (btn) {
      btn.textContent = this.state.isPaused ? '继续' : '暂停';
    }
    Helpers.log(this.state.isPaused ? '已暂停' : '已继续', 'info');
  },

  // 停止
  stop() {
    this.state.isRunning = false;
    this.state.isPaused = false;
    Helpers.log('正在停止投递任务...', 'warning');
    this.updateUI();
  },

  // 更新 UI
  updateUI() {
    const startBtn = document.getElementById('ba-start');
    const pauseBtn = document.getElementById('ba-pause');
    const stopBtn = document.getElementById('ba-stop');

    if (startBtn) startBtn.disabled = this.state.isRunning;
    if (pauseBtn) pauseBtn.disabled = !this.state.isRunning;
    if (stopBtn) stopBtn.disabled = !this.state.isRunning;
  },

  // 更新统计 UI
  updateStatsUI() {
    const appliedEl = document.getElementById('ba-applied');
    const failedEl = document.getElementById('ba-failed');
    const remainingEl = document.getElementById('ba-remaining');
    const progressBar = document.getElementById('ba-progress-bar');

    if (appliedEl) appliedEl.textContent = this.state.appliedCount;
    if (failedEl) failedEl.textContent = this.state.failedCount;
    if (remainingEl) {
      const remaining = Math.max(0, this.state.config.maxApply - this.state.appliedCount);
      remainingEl.textContent = remaining;
    }

    if (progressBar) {
      const progress = (this.state.appliedCount / this.state.config.maxApply) * 100;
      progressBar.style.width = `${progress}%`;
    }
  },

  // 更新当前职位 UI
  updateCurrentJobUI(job) {
    const currentJobEl = document.getElementById('ba-current-job');
    if (currentJobEl && job) {
      currentJobEl.innerHTML = `
        <div class="ba-job-title">${job.title}</div>
        <div class="ba-job-company">${job.company}</div>
        <div class="ba-job-salary">${job.salary}</div>
        ${job.matchScore ? `<div class="ba-job-score">匹配度: ${job.matchScore}%</div>` : ''}
      `;
    }
  }
};

// 导出全局对象
window.AutoApply = AutoApply;
