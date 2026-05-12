import OpenAI from 'openai';
import { createModuleLogger } from './logger.js';
import { withRetry } from './retry.js';

const logger = createModuleLogger('classifier');

const defaultCategories = [
  'technology',
  'finance',
  'entertainment',
  'sports',
  'health',
  'education',
  'lifestyle',
  'news',
  'gaming',
  'fashion',
];

export default class ContentClassifier {
  constructor(config) {
    this.config = config;
    this.categories = config.categories || defaultCategories;
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
      baseURL: config.openai.baseURL,
    });
  }

  async classify(content) {
    logger.info('Classifying content...');
    
    const prompt = `
You are a content classification expert. Classify the following content into ONE of these categories:

Categories: ${this.categories.join(', ')}

Content to classify:
Title: ${content.title || 'N/A'}
Description: ${content.description || content.text || 'N/A'}

Return ONLY the category name in JSON format: {"category": "category_name"}
`;

    try {
      const result = await withRetry(
        async () => {
          const completion = await this.openai.chat.completions.create({
            model: this.config.openai.model,
            messages: [
              { role: 'system', content: 'You are a content classification expert. Return only JSON.' },
              { role: 'user', content: prompt },
            ],
            temperature: 0.1,
            response_format: { type: 'json_object' },
          });
          return completion;
        },
        this.config.retry
      );

      const responseText = result.choices[0].message.content;
      const parsed = JSON.parse(responseText);
      
      const category = parsed.category || 'news';
      
      logger.info(`Content classified as: ${category}`);
      
      return {
        category,
        confidence: 0.85,
        categories: this.categories,
      };
    } catch (error) {
      logger.error('Classification failed, falling back to default', { error: error.message });
      return {
        category: 'news',
        confidence: 0.5,
        categories: this.categories,
      };
    }
  }

  async batchClassify(contents) {
    logger.info(`Batch classifying ${contents.length} items...`);
    
    const results = [];
    
    for (const content of contents) {
      try {
        const classification = await this.classify(content);
        results.push({
          ...content,
          classification,
        });
      } catch (error) {
        logger.warn(`Failed to classify item`, { error: error.message });
        results.push({
          ...content,
          classification: {
            category: 'news',
            confidence: 0.5,
          },
        });
      }
    }
    
    return results;
  }

  // Simple rule-based fallback classifier
  classifyFallback(content) {
    const text = (content.title + ' ' + (content.description || content.text || '')).toLowerCase();
    
    const keywordMap = {
      technology: ['ai', 'tech', '科技', '人工智能', '芯片', '互联网', 'app', 'software', '代码', '程序'],
      finance: ['股票', '基金', '投资', '理财', '金融', 'bank', 'money', '财经', '经济'],
      entertainment: ['明星', '电影', '综艺', '音乐', '娱乐', 'movie', 'celebrity', '八卦'],
      sports: ['足球', '篮球', '比赛', '运动', 'sport', 'olympic', '奥运', '球队'],
      health: ['健康', '医疗', '医生', '病', 'health', 'medical', '药', '养生'],
      education: ['教育', '学习', '学校', '考试', '学生', 'education', '留学', '考研'],
      gaming: ['游戏', 'gaming', '电竞', 'play', '玩家', '手游', '网游'],
      fashion: ['时尚', '穿搭', '美妆', 'fashion', '品牌', '奢侈品', '护肤'],
    };
    
    let bestCategory = 'news';
    let maxMatches = 0;
    
    for (const [category, keywords] of Object.entries(keywordMap)) {
      const matches = keywords.filter(keyword => text.includes(keyword)).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        bestCategory = category;
      }
    }
    
    return {
      category: bestCategory,
      confidence: maxMatches > 0 ? 0.7 : 0.5,
      method: 'rule-based',
    };
  }
}
