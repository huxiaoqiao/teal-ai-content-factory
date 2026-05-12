import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';

import GongzhonghaoGenerator from '../src/generators/gongzhonghao.js';
import XiaohongshuGenerator from '../src/generators/xiaohongshu.js';
import BilibiliGenerator from '../src/generators/bilibili.js';
import ZhihuGenerator from '../src/generators/zhihu.js';

const mockConfig = {
  openai: {
    apiKey: 'test-key',
    baseURL: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 1000,
  },
  retry: {
    maxRetries: 2,
  },
};

describe('Content Generators', () => {
  describe('GongzhonghaoGenerator', () => {
    let generator;
    
    beforeEach(() => {
      generator = new GongzhonghaoGenerator(mockConfig);
    });
    
    it('should create generator instance', () => {
      assert.ok(generator);
      assert.ok(generator.openai);
    });
    
    it('should extract title from content', () => {
      const content = '# 这是标题\n\n正文内容';
      const title = generator.extractTitle(content);
      assert.strictEqual(title, '这是标题');
    });
    
    it('should handle content without markdown title', () => {
      const content = '这是普通标题\n\n正文内容';
      const title = generator.extractTitle(content);
      assert.ok(title.length > 0);
    });
    
    it('should convert to markdown', () => {
      const article = { content: '# Test\n\nContent' };
      const markdown = generator.toMarkdown(article);
      assert.strictEqual(markdown, '# Test\n\nContent');
    });
    
    it('should convert to JSON', () => {
      const article = { title: 'Test', content: 'Content' };
      const json = generator.toJSON(article);
      const parsed = JSON.parse(json);
      assert.strictEqual(parsed.title, 'Test');
    });
  });
  
  describe('XiaohongshuGenerator', () => {
    let generator;
    
    beforeEach(() => {
      generator = new XiaohongshuGenerator(mockConfig);
    });
    
    it('should create generator instance', () => {
      assert.ok(generator);
    });
    
    it('should extract title from content', () => {
      const content = '🔥 爆款标题\n\n正文内容';
      const title = generator.extractTitle(content);
      assert.ok(title.includes('爆款标题'));
    });
    
    it('should extract tags from content', () => {
      const content = '内容\n#标签1 #标签2 #标签3';
      const tags = generator.extractTags(content);
      assert.ok(tags.includes('标签1'));
      assert.ok(tags.includes('标签2'));
      assert.ok(tags.includes('标签3'));
    });
    
    it('should remove duplicate tags', () => {
      const content = '#标签 #标签 #标签';
      const tags = generator.extractTags(content);
      assert.strictEqual(tags.length, 1);
    });
  });
  
  describe('BilibiliGenerator', () => {
    let generator;
    
    beforeEach(() => {
      generator = new BilibiliGenerator(mockConfig);
    });
    
    it('should create generator instance', () => {
      assert.ok(generator);
    });
    
    it('should extract title from content', () => {
      const content = '【视频标题】\nB站超火视频标题';
      const title = generator.extractTitle(content);
      assert.strictEqual(title, 'B站超火视频标题');
    });
    
    it('should extract timestamps from content', () => {
      const content = '00:00 开场\n01:30 第一部分\n05:00 结尾';
      const timestamps = generator.extractTimestamps(content);
      assert.ok(timestamps.length >= 3);
      assert.ok(timestamps.some(t => t.time === '00:00'));
      assert.ok(timestamps.some(t => t.time === '01:30'));
    });
    
    it('should handle hh:mm:ss timestamps', () => {
      const content = '00:01:30 开场';
      const timestamps = generator.extractTimestamps(content);
      assert.ok(timestamps.some(t => t.time === '00:01:30'));
    });
  });
  
  describe('ZhihuGenerator', () => {
    let generator;
    
    beforeEach(() => {
      generator = new ZhihuGenerator(mockConfig);
    });
    
    it('should create generator instance', () => {
      assert.ok(generator);
    });
    
    it('should format question properly', () => {
      assert.strictEqual(generator.formatQuestion('如何学习编程？'), '如何学习编程？');
      assert.strictEqual(generator.formatQuestion('如何学习编程'), '如何学习编程？');
      assert.strictEqual(generator.formatQuestion('AI技术'), '如何看待AI技术？');
    });
    
    it('should convert to markdown with title', () => {
      const answer = { title: '如何学习？', content: '多练习' };
      const markdown = generator.toMarkdown(answer);
      assert.ok(markdown.startsWith('# 如何学习？'));
    });
    
    it('should convert to JSON', () => {
      const answer = { title: 'Test', content: 'Content' };
      const json = generator.toJSON(answer);
      const parsed = JSON.parse(json);
      assert.strictEqual(parsed.title, 'Test');
      assert.strictEqual(parsed.content, 'Content');
    });
  });
});
