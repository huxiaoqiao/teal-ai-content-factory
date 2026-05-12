import OpenAI from 'openai';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('xiaohongshu-generator');

export default class XiaohongshuGenerator {
  constructor(config) {
    this.config = config;
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
      baseURL: config.openai.baseURL,
    });
  }

  async generate(topic, options = {}) {
    logger.info(`Generating Xiaohongshu post for: ${topic}`);
    
    const {
      category = 'lifestyle',
      tone = 'friendly',
    } = options;

    const systemPrompt = `
你是一位小红书爆款内容创作专家，深谙小红书的内容风格和用户喜好。
你的创作特点：
1. 标题吸睛，善用emoji，包含关键词
2. 口语化表达，亲切自然，像闺蜜聊天
3. 善用符号和分隔线，排版美观
4. 内容实用，有干货，能解决用户痛点
5. 适当使用小红书流行语和网络热词
6. 结尾有互动引导
7. 标签精准，包含热门标签
`;

    const userPrompt = `
请根据以下主题创作一篇小红书笔记：

主题：${topic}
分类：${category}
风格：${tone}

小红书笔记要求：
1. 标题：吸睛有亮点，包含2-3个emoji，突出核心价值
2. 开头：1-2句话抓住眼球，可以用提问、种草、共鸣等方式
3. 正文：分点列出干货（用emoji或数字标记），每点1-3句话
4. 结尾：总结+互动引导（提问或号召）
5. 标签：5-10个相关标签（#开头）

请使用大量emoji和生动的表情符号，让内容更活泼！
语气要亲切，像和闺蜜分享好物/经验！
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
            temperature: 0.9,
            max_tokens: this.config.openai.maxTokens,
          });
          return completion;
        },
        this.config.retry
      );

      const content = result.choices[0].message.content;
      
      const post = {
        title: this.extractTitle(content),
        topic,
        category,
        platform: 'xiaohongshu',
        tone,
        content,
        tags: this.extractTags(content),
        createdAt: new Date().toISOString(),
        format: 'markdown',
      };

      logger.info(`Successfully generated Xiaohongshu post: ${post.title}`);
      
      return post;
    } catch (error) {
      logger.error('Failed to generate Xiaohongshu post', { error: error.message });
      throw error;
    }
  }

  extractTitle(content) {
    const lines = content.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('# ') && trimmed.length > 3) {
        // Check if it looks like a title (has emojis or is all caps)
        const emojiRegex = /[\u{1F300}-\u{1F9FF}]/u;
        if (emojiRegex.test(trimmed) || trimmed.length < 50) {
          return trimmed.replace(/^[#*]+/, '').trim();
        }
      }
    }
    return '小红书爆款笔记';
  }

  extractTags(content) {
    const tagRegex = /#([^\s#]+)/g;
    const tags = [];
    let match;
    while ((match = tagRegex.exec(content)) !== null) {
      tags.push(match[1]);
    }
    return [...new Set(tags)]; // Remove duplicates
  }

  async generateBatch(topics, options = {}) {
    logger.info(`Batch generating ${topics.length} Xiaohongshu posts...`);
    
    const results = [];
    
    for (const topic of topics) {
      try {
        const post = await this.generate(topic, options);
        results.push(post);
      } catch (error) {
        logger.warn(`Failed to generate post for topic: ${topic}`, { error: error.message });
        results.push({
          topic,
          error: error.message,
          success: false,
        });
      }
    }
    
    return results;
  }

  toMarkdown(post) {
    return post.content;
  }

  toJSON(post) {
    return JSON.stringify(post, null, 2);
  }
}
