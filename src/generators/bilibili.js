import OpenAI from 'openai';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('bilibili-generator');

export default class BilibiliGenerator {
  constructor(config) {
    this.config = config;
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
      baseURL: config.openai.baseURL,
    });
  }

  async generate(topic, options = {}) {
    logger.info(`Generating Bilibili video script for: ${topic}`);
    
    const {
      category = 'technology',
      tone = 'engaging',
      duration = 300, // seconds, 5 minutes default
    } = options;

    const systemPrompt = `
你是一位资深的B站视频脚本创作专家，熟悉B站用户的喜好和视频节奏。
你的脚本特点：
1. 开头3秒抓住观众，有悬念或爆点
2. 节奏明快，信息密度适中
3. 语言口语化，有网感，适当使用B站梗
4. 有弹幕互动点设计
5. 分镜清晰，带有时间轴
6. 结尾有一键三连引导
7. 包含封面和标题建议
`;

    const userPrompt = `
请根据以下主题创作一个B站视频脚本：

主题：${topic}
分类：${category}
风格：${tone}
时长：约${duration}秒（${Math.round(duration / 60)}分钟）

脚本要求：

【视频标题】
- 主标题（吸引点击）
- 副标题（补充说明）

【封面建议】
- 视觉元素
- 文字文案
- 配色方案

【视频脚本】
请按时间轴分镜撰写，包含以下要素：
- 时间点（从00:00开始）
- 画面内容描述
- 台词/旁白
- 字幕/BGM/音效提示
- 弹幕互动设计

脚本结构：
1. 开场（0-10秒）：钩子，抓住观众
2. 引入（10-30秒）：自我介绍+主题介绍
3. 主体内容：分3-5个部分，每部分约1-2分钟
4. 总结（最后30秒）：核心要点回顾
5. 结尾引导：一键三连+关注+评论互动

请确保语言风格符合B站用户的喜好，适当使用网络热词！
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
            temperature: 0.85,
            max_tokens: this.config.openai.maxTokens,
          });
          return completion;
        },
        this.config.retry
      );

      const content = result.choices[0].message.content;
      
      const script = {
        title: this.extractTitle(content),
        topic,
        category,
        platform: 'bilibili',
        tone,
        duration,
        content,
        timestamps: this.extractTimestamps(content),
        createdAt: new Date().toISOString(),
        format: 'markdown',
      };

      logger.info(`Successfully generated Bilibili video script: ${script.title}`);
      
      return script;
    } catch (error) {
      logger.error('Failed to generate Bilibili video script', { error: error.message });
      throw error;
    }
  }

  extractTitle(content) {
    // Try to find "视频标题" section
    const titleMatch = content.match(/【视频标题】\s*\n\s*[-*]*\s*(.+)/i) ||
                      content.match(/视频标题[：:]\s*(.+)/i) ||
                      content.match(/标题[：:]\s*(.+)/i);
    
    if (titleMatch) {
      return titleMatch[1].trim();
    }
    
    // Fallback: first line
    const lines = content.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && trimmed.length > 5 && !trimmed.startsWith('【')) {
        return trimmed.replace(/^[#*\-]+/, '').trim();
      }
    }
    return 'B站视频脚本';
  }

  extractTimestamps(content) {
    const timestamps = [];
    const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?)/g;
    
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      const match = line.match(timeRegex);
      if (match) {
        timestamps.push({
          time: match[0],
          description: line.replace(timeRegex, '').trim().substring(0, 100),
        });
      }
    });
    
    return timestamps;
  }

  async generateBatch(topics, options = {}) {
    logger.info(`Batch generating ${topics.length} Bilibili video scripts...`);
    
    const results = [];
    
    for (const topic of topics) {
      try {
        const script = await this.generate(topic, options);
        results.push(script);
      } catch (error) {
        logger.warn(`Failed to generate script for topic: ${topic}`, { error: error.message });
        results.push({
          topic,
          error: error.message,
          success: false,
        });
      }
    }
    
    return results;
  }

  toMarkdown(script) {
    return script.content;
  }

  toJSON(script) {
    return JSON.stringify(script, null, 2);
  }
}
