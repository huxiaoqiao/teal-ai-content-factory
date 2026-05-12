import axios from 'axios';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('zhihu-crawler');

const defaultConfig = {
  hotListUrl: 'https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total',
  timeout: 10000,
  maxItems: 20,
};

export default class ZhihuCrawler {
  constructor(config = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  async getHotTrends() {
    logger.info('Fetching Zhihu hot list...');
    
    try {
      const data = await withRetry(
        async () => {
          const response = await axios.get(this.config.hotListUrl, {
            timeout: this.config.timeout,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'application/json',
              'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
              'Referer': 'https://www.zhihu.com/hot',
              'x-requested-with': 'fetch',
            },
          });
          return response.data;
        },
        { maxRetries: 3 }
      );

      const trends = this.parseHotList(data);
      
      logger.info(`Successfully fetched ${trends.length} Zhihu hot items`);
      
      return {
        platform: 'zhihu',
        source: 'Zhihu Hot List',
        timestamp: new Date().toISOString(),
        trends: trends.slice(0, this.config.maxItems),
      };
    } catch (error) {
      logger.error('Failed to fetch Zhihu hot list', { error: error.message });
      throw error;
    }
  }

  parseHotList(data) {
    const trends = [];
    
    if (!data || !data.data) {
      return [];
    }
    
    data.data.forEach((item, index) => {
      const target = item.target || {};
      
      trends.push({
        rank: index + 1,
        title: target.title || '',
        description: target.excerpt || '',
        url: target.url ? `https://www.zhihu.com/question/${target.id}` : '',
        heat: item.detail_text ? this.parseHeat(item.detail_text) : 0,
        answerCount: target.answer_count || 0,
        followerCount: target.follower_count || 0,
        imageUrl: target.thumbnail || '',
        platform: 'zhihu',
      });
    });
    
    return trends;
  }

  parseHeat(heatText) {
    // Parse heat from strings like "1000 万热度" or "5000 热度"
    const match = heatText.match(/([\d.]+)\s*(万)?/);
    if (match) {
      let value = parseFloat(match[1]);
      if (match[2] === '万') {
        value *= 10000;
      }
      return Math.round(value);
    }
    return 0;
  }

  // Alternative: mock data for when crawling fails
  getMockData() {
    logger.warn('Using mock Zhihu hot list data');
    
    const mockTrends = [
      { rank: 1, title: '如何看待AI在各行业的应用？', description: '人工智能正在改变我们的生活...', heat: 8900000, answerCount: 1234 },
      { rank: 2, title: '2024年有哪些值得关注的科技趋势？', description: '从量子计算到生物技术...', heat: 7200000, answerCount: 856 },
      { rank: 3, title: '为什么现在年轻人更注重养生？', description: '健康意识的提升和生活压力...', heat: 5600000, answerCount: 2341 },
      { rank: 4, title: '如何评价当前的教育体制？', description: '应试教育与素质教育的平衡...', heat: 4800000, answerCount: 3456 },
      { rank: 5, title: '程序员如何保持技术竞争力？', description: '持续学习和职业规划...', heat: 3900000, answerCount: 567 },
      { rank: 6, title: '有哪些让你相见恨晚的高效方法？', description: '时间管理和效率工具...', heat: 3200000, answerCount: 1890 },
      { rank: 7, title: '如何培养深度思考能力？', description: '摆脱信息过载，提升认知...', heat: 2800000, answerCount: 678 },
      { rank: 8, title: '未来五年最有前景的行业是什么？', description: '行业趋势分析和职业建议...', heat: 2400000, answerCount: 1234 },
      { rank: 9, title: '如何建立健康的工作生活平衡？', description: '避免 burnout 的实用建议...', heat: 1900000, answerCount: 456 },
      { rank: 10, title: '有哪些值得长期坚持的好习惯？', description: '习惯养成和自我提升...', heat: 1600000, answerCount: 2100 },
    ];
    
    return {
      platform: 'zhihu',
      source: 'Zhihu Hot List (Mock)',
      timestamp: new Date().toISOString(),
      trends: mockTrends.slice(0, this.config.maxItems),
    };
  }
}
