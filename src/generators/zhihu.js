import OpenAI from 'openai';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('zhihu-generator');

export default class ZhihuGenerator {
  constructor(config) {
    this.config = config;
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
      baseURL: config.openai.baseURL,
    });
  }

  async generate(topic, options = {}) {
    logger.info(`Generating Zhihu Q&A answer for: ${topic}`);
    
    const {
      category = 'technology',
      tone = 'professional',
    } = options;

    const systemPrompt = `
你是一位知乎高赞答主，擅长撰写深度、专业、有见地的回答。
你的回答特点：
1. 开头先表明立场或给出结论
2. 逻辑清晰，分层论述，使用小标题
3. 有理有据，有数据支撑或案例分析
4. 有个人独特见解，观点鲜明
5. 结构完整：引言-论点-论据-总结
6. 语言专业但不晦涩，通俗易懂
7. 结尾有升华或金句
`;

    const userPrompt = `
请根据以下问题/主题撰写一篇知乎风格的深度回答：

主题：${topic}
分类：${category}
风格：${tone}

回答要求：
1. 开头：一句话给出核心观点/结论
2. 背景介绍：为什么这个问题重要，当前现状如何
3. 分论点：3-5个主要论点，每个论点包含：
   - 小标题
   - 详细论述
   - 数据/案例/引用支撑
4. 反驳常见误区（可选）
5. 总结与建议
6. 结尾升华或金句

请使用Markdown格式，确保：
- 使用## 小标题分隔各部分
- 适当使用加粗强调重点
- 引用数据时标注来源（可合理虚构）
- 段落长度适中，便于阅读

回答风格要专业、深度、有说服力，符合知乎高赞回答的调性！
`;

    try {
      const result = await withRetry(
        async () => {
          const completion = await this.openai.chat.completions.create({
            model: this.config.openai.model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.75,
            max_tokens: this.config.openai.maxTokens,
          });
          return completion;
        },
        this.config.retry
      );

      const content = result.choices[0].message.content;
      
      const answer = {
        title: this.formatQuestion(topic),
        topic,
        category,
        platform: 'zhihu',
        tone,
        content,
        wordCount: content.length,
        createdAt: new Date().toISOString(),
        format: 'markdown',
      };

      logger.info(`Successfully generated Zhihu answer: ${answer.title}`);
      
      return answer;
    } catch (error) {
      logger.error('Failed to generate Zhihu answer', { error: error.message });
      throw error;
    }
  }

  formatQuestion(topic) {
    // Make it sound like a Zhihu question
    if (topic.includes('？') || topic.includes('?')) {
      return topic;
    }
    if (topic.startsWith('如何') || topic.startsWith('怎么') || topic.startsWith('为什么')) {
      return topic + '？';
    }
    return `如何看待${topic}？`;
  }

  async generateBatch(topics, options = {}) {
    logger.info(`Batch generating ${topics.length} Zhihu answers...`);
    
    const results = [];
    
    for (const topic of topics) {
      try {
        const answer = await this.generate(topic, options);
        results.push(answer);
      } catch (error) {
        logger.warn(`Failed to generate answer for topic: ${topic}`, { error: error.message });
        results.push({
          topic,
          error: error.message,
          success: false,
        });
      }
    }
    
    return results;
  }

  toMarkdown(answer) {
    return `# ${answer.title}\n\n${answer.content}`;
  }

  toJSON(answer) {
    return JSON.stringify(answer, null, 2);
  }
}
