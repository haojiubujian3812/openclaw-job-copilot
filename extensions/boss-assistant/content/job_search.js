// content/job_search.js - 职位搜索模块

const JobSearch = {
  // 获取职位卡片列表
  async getJobCards() {
    await Helpers.waitForElement('.job-list-box');

    const cards = document.querySelectorAll('.job-card-wrapper');
    const jobs = [];

    cards.forEach(card => {
      try {
        const job = this.parseJobCard(card);
        if (job && job.title && job.url) {
          jobs.push(job);
        }
      } catch (error) {
        console.error('解析职位卡片失败:', error);
      }
    });

    return jobs;
  },

  // 解析单个职位卡片
  parseJobCard(card) {
    const job = {
      id: card.getAttribute('data-job-id') || Helpers.generateId(),
      title: card.querySelector('.job-name')?.textContent?.trim() || '',
      company: card.querySelector('.company-name')?.textContent?.trim() || '',
      salary: card.querySelector('.salary')?.textContent?.trim() || '',
      location: card.querySelector('.job-area')?.textContent?.trim() || '',
      experience: '',
      education: '',
      url: card.querySelector('.job-card-left')?.href || '',
      hrName: card.querySelector('.info-name')?.textContent?.trim() || '',
      hrTitle: card.querySelector('.info-title')?.textContent?.trim() || '',
      hrActive: card.querySelector('.info-state')?.textContent?.includes('在线') || false,
      element: card,
      matchScore: 0,
      status: 'pending'
    };

    // 解析标签（经验、学历等）
    const tags = card.querySelectorAll('.tag-list li');
    tags.forEach((tag, index) => {
      const text = tag.textContent?.trim() || '';
      if (index === 0) job.experience = text;
      if (index === 1) job.education = text;
    });

    // 解析薪资
    const salaryInfo = Helpers.parseSalary(job.salary);
    job.salaryMin = salaryInfo.min;
    job.salaryMax = salaryInfo.max;
    job.salaryAvg = salaryInfo.avg;

    return job;
  },

  // 获取职位详情
  async getJobDetail(jobUrl) {
    try {
      // 如果当前在职位详情页，直接解析
      const detailBox = document.querySelector('.job-detail-box');
      if (detailBox) {
        return this.parseJobDetail(detailBox);
      }

      // 否则需要点击职位卡片加载详情
      return null;
    } catch (error) {
      console.error('获取职位详情失败:', error);
      return null;
    }
  },

  // 解析职位详情
  parseJobDetail(detailBox) {
    return {
      title: detailBox.querySelector('.job-name')?.textContent?.trim() || '',
      company: detailBox.querySelector('.company-name')?.textContent?.trim() || '',
      salary: detailBox.querySelector('.salary')?.textContent?.trim() || '',
      description: detailBox.querySelector('.job-sec-text')?.textContent?.trim() || '',
      requirements: detailBox.querySelector('.job-request')?.textContent?.trim() || '',
      location: detailBox.querySelector('.job-location')?.textContent?.trim() || ''
    };
  },

  // 滚动加载更多职位
  async loadMoreJobs(scrollTimes = 3) {
    for (let i = 0; i < scrollTimes; i++) {
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: 'smooth'
      });
      await Helpers.sleep(1000 + Math.random() * 500);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await Helpers.sleep(500);
  },

  // 筛选职位
  filterJobs(jobs, config) {
    return jobs.filter(job => {
      // 薪资筛选
      if (config.salaryMin && job.salaryMax < config.salaryMin) {
        return false;
      }
      if (config.salaryMax && job.salaryMin > config.salaryMax) {
        return false;
      }

      // 公司黑名单
      if (Helpers.isInBlacklist(job.company, config.companyBlacklist)) {
        return false;
      }

      // 职位黑名单
      if (Helpers.isInBlacklist(job.title, config.titleBlacklist)) {
        return false;
      }

      // 关键词包含
      if (config.keywordsInclude) {
        const keywords = config.keywordsInclude.split(',').map(k => k.trim());
        const hasKeyword = keywords.some(k =>
          job.title.toLowerCase().includes(k.toLowerCase())
        );
        if (!hasKeyword) {
          return false;
        }
      }

      // 关键词排除
      if (config.keywordsExclude) {
        const keywords = config.keywordsExclude.split(',').map(k => k.trim());
        const hasExcluded = keywords.some(k =>
          job.title.toLowerCase().includes(k.toLowerCase()) ||
          (job.description && job.description.toLowerCase().includes(k.toLowerCase()))
        );
        if (hasExcluded) {
          return false;
        }
      }

      return true;
    });
  },

  // 使用 AI 筛选职位
  async filterJobsWithAI(jobs, config) {
    if (!config.llmApiKey || !config.smartFilter) {
      return jobs;
    }

    Helpers.log('正在使用 AI 筛选职位...', 'info');

    const filteredJobs = [];
    const resumeText = config.resumeText || '求职者';

    for (const job of jobs) {
      try {
        // 获取职位详情
        const jobDetail = await this.getJobDetail(job.url);

        // 调用 LLM 评估匹配度
        const prompt = Prompts.evaluateJobMatch(resumeText, {
          ...job,
          ...jobDetail
        });

        const response = await LLMClient.call(prompt, config);

        // 解析 JSON 响应
        let result;
        try {
          // 尝试提取 JSON
          const jsonMatch = response.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            result = JSON.parse(jsonMatch[0]);
          } else {
            result = { score: 50, recommend: true };
          }
        } catch (e) {
          result = { score: 50, recommend: true };
        }

        job.matchScore = result.score || 50;
        job.matchReasons = result.reasons || [];
        job.matchConcerns = result.concerns || [];

        // 根据阈值筛选
        if (job.matchScore >= config.threshold) {
          filteredJobs.push(job);
        }

        // 延迟避免频率限制
        await Helpers.sleep(500);

      } catch (error) {
        console.error('AI 筛选失败:', error);
        // 出错时默认保留
        job.matchScore = 50;
        filteredJobs.push(job);
      }
    }

    // 按匹配度排序
    filteredJobs.sort((a, b) => b.matchScore - a.matchScore);

    return filteredJobs;
  },

  // 生成词云数据
  async generateWordCloud(jobs, config) {
    if (!config.llmApiKey) {
      return null;
    }

    try {
      const prompt = Prompts.analyzeJobKeywords(jobs);
      const response = await LLMClient.call(prompt, config);

      // 解析 JSON 响应
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return null;
    } catch (error) {
      console.error('生成词云失败:', error);
      return null;
    }
  }
};

// 导出全局对象
window.JobSearch = JobSearch;
