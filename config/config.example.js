// Copy this file to config.js and fill in your actual values
export default {
  // OpenAI Configuration
  openai: {
    apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here',
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 2000,
  },

  // Crawler Configuration
  crawlers: {
    weibo: {
      enabled: true,
      hotSearchUrl: 'https://s.weibo.com/top/summary',
      timeout: 10000,
      maxItems: 20,
    },
    zhihu: {
      enabled: true,
      hotListUrl: 'https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total',
      timeout: 10000,
      maxItems: 20,
    },
    xiaohongshu: {
      enabled: true,
      hotKeywordsUrl: 'https://www.xiaohongshu.com',
      timeout: 10000,
      maxItems: 20,
    },
    wechat: {
      enabled: true,
      hotArticlesUrl: 'https://weixin.sogou.com',
      timeout: 10000,
      maxItems: 10,
    },
  },

  // Retry Configuration
  retry: {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    factor: 2,
  },

  // Scheduler Configuration
  scheduler: {
    // Cron expressions (default: every 2 hours)
    hotTrendCron: '0 */2 * * *',
    contentGenerationCron: '0 9,15,21 * * *',
    timezone: 'Asia/Shanghai',
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    filename: 'logs/app-%DATE%.log',
    maxFiles: '30d',
    maxSize: '20m',
  },

  // Output Configuration
  output: {
    markdownDir: 'output/markdown',
    jsonDir: 'output/json',
  },

  // Content Classification Categories
  categories: [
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
  ],
};
