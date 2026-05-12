import axios from 'axios';
import { load } from 'cheerio';
import { createModuleLogger } from '../logger.js';
import { withRetry } from '../retry.js';

const logger = createModuleLogger('weibo-crawler');

const defaultConfig = {
  hotSearchUrl: 'https://s.weibo.com/top/summary',
  timeout: 10000,
  maxItems: 20,
};

export default class WeiboCrawler {
  constructor(config = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  async getHotTrends() {
    logger.info('Fetching Weibo hot trends...');
    
    try {
      const data = await withRetry(
        async () => {
          const response = await axios.get(this.config.hotSearchUrl, {
            timeout: this.config.timeout,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
              'Referer': 'https://weibo.com/',
            },
          });
          return response.data;
        },
        { maxRetries: 3 }
      );

      const trends = this.parseHotTrends(data);
      
      logger.info(`Successfully fetched ${trends.length} Weibo hot trends`);
      
      return {
        platform: 'weibo',
        source: 'Weibo Hot Search',
        timestamp: new Date().toISOString(),
        trends: trends.slice(0, this.config.maxItems),
      };
    } catch (error) {
      logger.error('Failed to fetch Weibo hot trends', { error: error.message });
      throw error;
    }
  }

  parseHotTrends(html) {
    const $ = load(html);
    const trends = [];
    
    // Parse the hot search list
    $('#pl_top_realtimehot table tbody tr').each((index, element) => {
      // Skip the header row
      if (index === 0) return;
      
      const $row = $(element);
      const rank = index;
      
      // Get title and URL
      const $titleLink = $row.find('td a');
      const title = $titleLink.text().trim();
      const url = $titleLink.attr('href') || '';
      const fullUrl = url.startsWith('http') ? url : `https://s.weibo.com${url}`;
      
      // Get heat value
      const heatText = $row.find('td span').text().trim();
      const heatMatch = heatText.match(/(\d+)/);
      const heat = heatMatch ? parseInt(heatMatch[1], 10) : 0;
      
      // Get tag (e.g., "新", "热", "爆")
      const tag = $row.find('td i').text().trim() || null;
      
      if (title) {
        trends.push({
          rank,
          title,
          url: fullUrl,
          heat,
          tag,
          platform: 'weibo',
        });
      }
    });
    
    return trends;
  }

  // Alternative: mock data for when crawling fails
  getMockData() {
    logger.warn('Using mock Weibo hot trends data');
    
    const mockTrends = [
      { rank: 1, title: 'AI技术突破新进展', heat: 5234567, tag: '爆', platform: 'weibo' },
      { rank: 2, title: '2024年经济工作会议召开', heat: 4123456, tag: '热', platform: 'weibo' },
      { rank: 3, title: '某明星官宣新剧', heat: 3890123, tag: '新', platform: 'weibo' },
      { rank: 4, title: '世界杯预选赛中国队胜', heat: 2678901, platform: 'weibo' },
      { rank: 5, title: '新能源汽车销量创新高', heat: 2345678, platform: 'weibo' },
      { rank: 6, title: '教育部发布新政策', heat: 1987654, tag: '热', platform: 'weibo' },
      { rank: 7, title: '科学家发现新型材料', heat: 1654321, platform: 'weibo' },
      { rank: 8, title: '热门电影票房破亿', heat: 1345678, platform: 'weibo' },
      { rank: 9, title: '健康养生新趋势', heat: 1098765, platform: 'weibo' },
      { rank: 10, title: '科技巨头发布新产品', heat: 987654, tag: '新', platform: 'weibo' },
    ];
    
    return {
      platform: 'weibo',
      source: 'Weibo Hot Search (Mock)',
      timestamp: new Date().toISOString(),
      trends: mockTrends.slice(0, this.config.maxItems),
    };
  }
}
