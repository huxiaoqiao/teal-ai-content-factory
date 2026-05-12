import OpenAI from 'openai';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('gongzhonghao-generator');

export default class GongzhonghaoGenerator {
  constructor(config) {
    this.config = config;
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
      baseURL: config.openai.baseURL,
    });
  }

  async generate(topic, options = {}) {
    logger.info(`Generating WeChat Official Account article for: ${topic}`);
    
    const {
      category = 'technology',
      tone = 'professional',
      wordCount = 2000,
    } = options;

    const systemPrompt = `
你是一位资深的微信公众号内容编辑专家，擅长撰写高质量、有深度的公众号文章。
你的文章特点：
1. 标题吸引眼球，有悬念或价值感
2. 开头引人入胜，能抓住读者注意力
3. 结构清晰，逻辑严谨，分点论述
4. 内容有深度，有独特见解
5. 结尾有总结和互动引导
6. 适当使用emoji增加可读性
7. 每段不宜过长，适合手机阅读
`;

    const userPrompt = `
请根据以下主题撰写一篇微信公众号文章：

主题：${topic}
分类：${category}
风格：${tone}
字数：约${wordCount}字

文章结构要求：
1. 一个吸引人的标题（包含emoji）
2. 开头引言（100-200字）
3. 3-5个主要论点，每个论点包含小标题和详细内容
4. 一个实用案例或数据分析
5. 总结与展望
6. 结尾互动（提问引导读者留言）

请使用Markdown格式输出，确保排版清晰，适合手机阅读。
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
            temperature: this.config.openai.temperature,
            max_tokens: this.config.openai.maxTokens,
          });
          return completion;
        },
        this.config.retry
      );

      const content = result.choices[0].message.content;
      
      const article = {
        title: this.extractTitle(content),
        topic,
        category,
        platform: 'gongzhonghao',
        tone,
        wordCount,
        content,
        createdAt: new Date().toISOString(),
        format: 'markdown',
      };

      logger.info(`Successfully generated WeChat Official Account article: ${article.title}`);
      
      return article;
    } catch (error) {
      logger.error('Failed to generate WeChat Official Account article', { error: error.message });
      throw error;
    }
  }

  extractTitle(content) {
    // Try to extract title from first line or first heading
    const lines = content.split('\n');
    for (const line of lines) {
      const headingMatch = line.match(/^#\s+(.+)/);
      if (headingMatch) {
        return headingMatch[1].trim();
      }
      if (line.trim() && line.trim().length > 5) {
        // Remove emojis for clean title
        return line.trim().replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim();
      }
    }
    return '未命名文章';
  }

  async generateBatch(topics, options = {}) {
    logger.info(`Batch generating ${topics.length} WeChat Official Account articles...`);
    
    const results = [];
    
    for (const topic of topics) {
      try {
        const article = await this.generate(topic, options);
        results.push(article);
      } catch (error) {
        logger.warn(`Failed to generate article for topic: ${topic}`, { error: error.message });
        results.push({
          topic,
          error: error.message,
          success: false,
        });
      }
    }
    
    return results;
  }

  toMarkdown(article) {
    return article.content;
  }

  toJSON(article) {
    return JSON.stringify(article, null, 2);
  }
}
