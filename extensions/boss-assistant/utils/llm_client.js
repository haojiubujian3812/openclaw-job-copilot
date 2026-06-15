// utils/llm_client.js - LLM API 调用模块

const LLMClient = {
  // Gemini API 调用
  async callGemini(prompt, apiKey, model = 'gemini-3.1-flash-lite') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API 错误: ${response.status}`);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    } catch (error) {
      console.error('Gemini API 调用失败:', error);
      throw error;
    }
  },

  // OpenAI API 调用
  async callOpenAI(prompt, apiKey, model = 'gpt-4o-mini') {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API 错误: ${response.status}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || '';

    } catch (error) {
      console.error('OpenAI API 调用失败:', error);
      throw error;
    }
  },

  // DeepSeek API 调用
  async callDeepSeek(prompt, apiKey, model = 'deepseek-chat') {
    try {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API 错误: ${response.status}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || '';

    } catch (error) {
      console.error('DeepSeek API 调用失败:', error);
      throw error;
    }
  },

  // 统一调用接口
  async call(prompt, config) {
    const { llmApiKey, llmModel, llmProvider = 'gemini' } = config;

    if (!llmApiKey) {
      throw new Error('未配置 LLM API Key，请在设置页面配置');
    }

    switch (llmProvider) {
      case 'gemini':
        return this.callGemini(prompt, llmApiKey, llmModel);
      case 'openai':
        return this.callOpenAI(prompt, llmApiKey, llmModel);
      case 'deepseek':
        return this.callDeepSeek(prompt, llmApiKey, llmModel);
      default:
        throw new Error(`不支持的 LLM 提供商: ${llmProvider}`);
    }
  }
};

// 职位评估提示词
const Prompts = {
  // 评估职位匹配度
  evaluateJobMatch(resumeText, jobDetail) {
    return `
你是一个专业的职业顾问。请根据求职者的简历和职位描述，评估匹配度。

【求职者简历摘要】
${resumeText.substring(0, 1500)}

【职位信息】
职位名称：${jobDetail.title}
公司名称：${jobDetail.company}
薪资范围：${jobDetail.salary}
工作经验：${jobDetail.experience}
学历要求：${jobDetail.education}

【职位描述】
${jobDetail.description?.substring(0, 1000) || '无'}

【任职要求】
${jobDetail.requirements?.substring(0, 1000) || '无'}

请评估该职位与求职者的匹配度，返回一个JSON格式的结果：
{
  "score": <0-100的匹配度分数>,
  "reasons": ["匹配原因1", "匹配原因2"],
  "concerns": ["顾虑点1", "顾虑点2"],
  "recommend": <true/false 是否推荐投递>
}

只返回JSON，不要其他内容。
`;
  },

  // 生成打招呼语
  generateGreeting(job, resumeText) {
    return `
你是一个求职者，需要给HR发送一段简短的打招呼语。

【职位信息】
职位：${job.title}
公司：${job.company}
HR：${job.hrName || 'HR'}（${job.hrTitle || '招聘负责人'}）

【我的简历摘要】
${resumeText.substring(0, 800)}

请生成一段50字以内的打招呼语，要求：
1. 简洁有力，突出个人优势
2. 表达对职位的兴趣
3. 引导进一步沟通
4. 语气专业但友好

只返回打招呼语内容，不要其他内容。
`;
  },

  // 分析岗位关键词
  analyzeJobKeywords(jobs) {
    const jobTexts = jobs.map(j => `${j.title} ${j.description || ''}`).join('\n');

    return `
请分析以下职位描述，提取最热门的技能关键词：

${jobTexts.substring(0, 3000)}

请返回一个JSON数组，包含前20个最热门的技能关键词及其出现频率：
[{"keyword": "技能名称", "count": 出现次数}]

只返回JSON数组，不要其他内容。
`;
  }
};

// 导出全局对象
window.LLMClient = LLMClient;
window.Prompts = Prompts;
