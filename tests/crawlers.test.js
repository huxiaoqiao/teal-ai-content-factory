import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';

import WeiboCrawler from '../src/crawlers/weibo.js';
import ZhihuCrawler from '../src/crawlers/zhihu.js';
import XiaohongshuCrawler from '../src/crawlers/xiaohongshu.js';
import WechatCrawler from '../src/crawlers/wechat.js';

describe('Crawlers', () => {
  describe('WeiboCrawler', () => {
    let crawler;
    
    beforeEach(() => {
      crawler = new WeiboCrawler({ maxItems: 5 });
    });
    
    it('should create WeiboCrawler instance', () => {
      assert.ok(crawler);
      assert.strictEqual(crawler.config.maxItems, 5);
    });
    
    it('should return mock data', () => {
      const result = crawler.getMockData();
      assert.strictEqual(result.platform, 'weibo');
      assert.ok(Array.isArray(result.trends));
      assert.strictEqual(result.trends.length, 5);
      assert.ok(result.trends[0].title);
      assert.ok(result.trends[0].rank);
    });
    
    it('should have correct trend structure', () => {
      const result = crawler.getMockData();
      const trend = result.trends[0];
      
      assert.ok('rank' in trend);
      assert.ok('title' in trend);
      assert.ok('heat' in trend);
      assert.ok('platform' in trend);
      assert.strictEqual(trend.platform, 'weibo');
    });
  });
  
  describe('ZhihuCrawler', () => {
    let crawler;
    
    beforeEach(() => {
      crawler = new ZhihuCrawler({ maxItems: 5 });
    });
    
    it('should create ZhihuCrawler instance', () => {
      assert.ok(crawler);
    });
    
    it('should return mock data', () => {
      const result = crawler.getMockData();
      assert.strictEqual(result.platform, 'zhihu');
      assert.ok(Array.isArray(result.trends));
      assert.strictEqual(result.trends.length, 5);
    });
    
    it('should parse heat values correctly', () => {
      assert.strictEqual(crawler.parseHeat('1000 万热度'), 10000000);
      assert.strictEqual(crawler.parseHeat('5000 热度'), 5000);
      assert.strictEqual(crawler.parseHeat('invalid'), 0);
    });
    
    it('should have correct trend structure', () => {
      const result = crawler.getMockData();
      const trend = result.trends[0];
      
      assert.ok('rank' in trend);
      assert.ok('title' in trend);
      assert.ok('description' in trend);
      assert.ok('heat' in trend);
      assert.ok('answerCount' in trend);
    });
  });
  
  describe('XiaohongshuCrawler', () => {
    let crawler;
    
    beforeEach(() => {
      crawler = new XiaohongshuCrawler({ maxItems: 5 });
    });
    
    it('should create XiaohongshuCrawler instance', () => {
      assert.ok(crawler);
    });
    
    it('should return mock data', () => {
      const result = crawler.getMockData();
      assert.strictEqual(result.platform, 'xiaohongshu');
      assert.ok(Array.isArray(result.trends));
      assert.strictEqual(result.trends.length, 5);
    });
    
    it('should classify keywords correctly', () => {
      assert.strictEqual(crawler.classifyKeyword('护肤心得'), 'beauty');
      assert.strictEqual(crawler.classifyKeyword('穿搭分享'), 'fashion');
      assert.strictEqual(crawler.classifyKeyword('美食探店'), 'food');
      assert.strictEqual(crawler.classifyKeyword('其他内容'), 'general');
    });
    
    it('should have category in trends', () => {
      const result = crawler.getMockData();
      const trend = result.trends[0];
      assert.ok('category' in trend);
      assert.ok('keyword' in trend);
    });
  });
  
  describe('WechatCrawler', () => {
    let crawler;
    
    beforeEach(() => {
      crawler = new WechatCrawler({ maxItems: 5 });
    });
    
    it('should create WechatCrawler instance', () => {
      assert.ok(crawler);
    });
    
    it('should return mock data', () => {
      const result = crawler.getMockData();
      assert.strictEqual(result.platform, 'wechat');
      assert.ok(Array.isArray(result.articles));
      assert.strictEqual(result.articles.length, 5);
    });
    
    it('should parse relative dates', () => {
      const result1 = crawler.parseDate('2小时前');
      const result2 = crawler.parseDate('3天前');
      
      assert.ok(new Date(result1).getTime() > 0);
      assert.ok(new Date(result2).getTime() > 0);
    });
    
    it('should have correct article structure', () => {
      const result = crawler.getMockData();
      const article = result.articles[0];
      
      assert.ok('rank' in article);
      assert.ok('title' in article);
      assert.ok('summary' in article);
      assert.ok('account' in article);
      assert.ok('views' in article);
    });
  });
});
