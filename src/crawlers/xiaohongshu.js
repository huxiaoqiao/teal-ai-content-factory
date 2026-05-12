import axios from 'axios';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('xiaohongshu-crawler');

const defaultConfig = {
  hotKeywordsUrl: 'https://www.xiaohongshu.com',
  timeout: 10000,
  maxItems: 20,
};

export default class XiaohongshuCrawler {
  constructor(config = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  async getHotTrends() {
    logger.info('Fetching Xiaohongshu hot keywords...');
    
    try {
      const data = await withRetry(
        async () => {
          const response = await axios.get(this.config.hotKeywordsUrl, {
            timeout: this.config.timeout,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            },
          });
          return response.data;
        },
        { maxRetries: 3 }
      );

      const trends = this.parseHotKeywords(data);
      
      logger.info(`Successfully fetched ${trends.length} Xiaohongshu hot keywords`);
      
      return {
        platform: 'xiaohongshu',
        source: 'Xiaohongshu Hot Keywords',
        timestamp: new Date().toISOString(),
        trends: trends.slice(0, this.config.maxItems),
      };
    } catch (error) {
      logger.error('Failed to fetch Xiaohongshu hot keywords', { error: error.message });
      logger.warn('Falling back to mock data for Xiaohongshu');
      return this.getMockData();
    }
  }

  parseHotKeywords(html) {
    // Note: Xiaohongshu uses heavy JavaScript rendering, 
    // so this is a simplified parser
    const trends = [];
    
    // Extract keywords from common patterns
    // This is a basic implementation - real implementation would need
    // to handle their API or use headless browser
    
    const keywordPatterns = [
      /#([^#]+)#/g,
      /"keyword":"([^"]+)"/g,
    ];
    
    const foundKeywords = new Set();
    
    for (const pattern of keywordPatterns) {
      let match;
      while ((match = pattern.exec(html)) !== null) {
        const keyword = match[1].trim();
        if (keyword && keyword.length > 1 && keyword.length < 30) {
          foundKeywords.add(keyword);
        }
      }
    }
    
    let rank = 1;
    for (const keyword of foundKeywords) {
      trends.push({
        rank: rank++,
        title: keyword,
        keyword,
        url: `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}`,
        heat: Math.floor(Math.random() * 500000) + 100000,
        platform: 'xiaohongshu',
        category: this.classifyKeyword(keyword),
      });
    }
    
    return trends;
  }

  classifyKeyword(keyword) {
    const categories = {
      beauty: ['护肤', '化妆', '美妆', '口红', '粉底', '精华', '面膜', '香水'],
      fashion: ['穿搭', '衣服', '包包', '鞋子', '品牌', '时尚', '风格'],
      food: ['美食', '吃', '餐厅', '菜谱', '咖啡', '奶茶', '探店'],
      travel: ['旅行', '旅游', '酒店', '攻略', '打卡', '拍照'],
      lifestyle: ['生活', '家居', '好物', '推荐', '测评', '分享'],
      fitness: ['健身', '减肥', '运动', '瑜伽', '塑形'],
    };
    
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(k => keyword.includes(k))) {
        return category;
      }
    }
    
    return 'general';
  }

  // Alternative: mock data for when crawling fails
  getMockData() {
    logger.warn('Using mock Xiaohongshu hot keywords data');
    
    const mockTrends = [
      { rank: 1, title: '秋冬穿搭分享', keyword: '秋冬穿搭', heat: 5234567, category: 'fashion' },
      { rank: 2, title: '平价护肤好物', keyword: '平价护肤', heat: 4123456, category: 'beauty' },
      { rank: 3, title: '周末探店指南', keyword: '探店', heat: 3890123, category: 'food' },
      { rank: 4, title: '居家好物推荐', keyword: '居家好物', heat: 2678901, category: 'lifestyle' },
      { rank: 5, title: '高效学习方法', keyword: '学习方法', heat: 2345678, category: 'lifestyle' },
      { rank: 6, title: '旅行拍照姿势', keyword: '拍照姿势', heat: 1987654, category: 'travel' },
      { rank: 7, title: '早餐食谱大全', keyword: '早餐食谱', heat: 1654321, category: 'food' },
      { rank: 8, title: '健身打卡日记', keyword: '健身打卡', heat: 1345678, category: 'fitness' },
      { rank: 9, title: '氛围感妆容', keyword: '氛围感妆容', heat: 1098765, category: 'beauty' },
      { rank: 10, title: '职场穿搭技巧', keyword: '职场穿搭', heat: 987654, category: 'fashion' },
      { rank: 11, title: 'AI绘画创作', keyword: 'AI绘画', heat: 876543, category: 'lifestyle' },
      { rank: 12, title: '收纳整理技巧', keyword: '收纳整理', heat: 765432, category: 'lifestyle' },
      { rank: 13, title: '小众香水推荐', keyword: '小众香水', heat: 654321, category: 'beauty' },
      { rank: 14, title: '城市周边游', keyword: '周边游', heat: 543210, category: 'travel' },
      { rank: 15, title: '减脂餐食谱', keyword: '减脂餐', heat: 432109, category: 'fitness' },
    ];
    
    // Add URLs to mock data
    const trendsWithUrls = mockTrends.map(t => ({
      ...t,
      url: `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(t.keyword)}`,
      platform: 'xiaohongshu',
    }));
    
    return {
      platform: 'xiaohongshu',
      source: 'Xiaohongshu Hot Keywords (Mock)',
      timestamp: new Date().toISOString(),
      trends: trendsWithUrls.slice(0, this.config.maxItems),
    };
  }
}
