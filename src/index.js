import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

import logger, { createModuleLogger } from './logger.js';
import { withRetry } from './retry.js';
import ContentClassifier from './classifier.js';
import Scheduler from './scheduler.js';

// Crawlers
import WeiboCrawler from './crawlers/weibo.js';
import ZhihuCrawler from './crawlers/zhihu.js';
import XiaohongshuCrawler from './crawlers/xiaohongshu.js';
import WechatCrawler from './crawlers/wechat.js';

// Content Generators
import GongzhonghaoGenerator from './generators/gongzhonghao.js';
import XiaohongshuGenerator from './generators/xiaohongshu.js';
import BilibiliGenerator from './generators/bilibili.js';
import ZhihuGenerator from './generators/zhihu.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const moduleLogger = createModuleLogger('main');

// Load configuration
async function loadConfig() {
  try {
    const configPath = path.join(__dirname, '../config/config.js');
    const configModule = await import(configPath);
    return configModule.default;
  } catch (error) {
    moduleLogger.warn('Custom config not found, using example config', { error: error.message });
    const exampleConfigPath = path.join(__dirname, '../config/config.example.js');
    const exampleConfigModule = await import(exampleConfigPath);
    return exampleConfigModule.default;
  }
}

export default class ContentFactory {
  constructor(config) {
    this.config = config;
    this.crawlers = {};
    this.generators = {};
    this.scheduler = null;
    this.classifier = null;
    this.isInitialized = false;
  }

  async initialize() {
    moduleLogger.info('Initializing AI Content Factory...');
    
    // Initialize crawlers
    this.crawlers = {
      weibo: new WeiboCrawler(this.config.crawlers.weibo),
      zhihu: new ZhihuCrawler(this.config.crawlers.zhihu),
      xiaohongshu: new XiaohongshuCrawler(this.config.crawlers.xiaohongshu),
      wechat: new WechatCrawler(this.config.crawlers.wechat),
    };
    
    // Initialize generators
    this.generators = {
      gongzhonghao: new GongzhonghaoGenerator(this.config),
      xiaohongshu: new XiaohongshuGenerator(this.config),
      bilibili: new BilibiliGenerator(this.config),
      zhihu: new ZhihuGenerator(this.config),
    };
    
    // Initialize classifier
    this.classifier = new ContentClassifier(this.config);
    
    // Initialize scheduler
    this.scheduler = new Scheduler(this.config);
    
    this.isInitialized = true;
    moduleLogger.info('AI Content Factory initialized successfully');
  }

  // Capture hot trends from all or specific platforms
  async captureHotTrends(platform = 'all', useMock = false) {
    moduleLogger.info(`Capturing hot trends from: ${platform}`);
    
    const results = {};
    const platforms = platform === 'all' 
      ? Object.keys(this.crawlers) 
      : [platform];
    
    for (const plat of platforms) {
      const crawler = this.crawlers[plat];
      if (!crawler) {
        moduleLogger.warn(`Unknown platform: ${plat}`);
        continue;
      }
      
      try {
        if (useMock) {
          results[plat] = crawler.getMockData();
        } else {
          results[plat] = await crawler.getHotTrends();
        }
      } catch (error) {
        moduleLogger.warn(`Failed to capture trends from ${plat}, using mock data`, { error: error.message });
        results[plat] = crawler.getMockData();
      }
    }
    
    return {
      timestamp: new Date().toISOString(),
      platforms: results,
    };
  }

  // Generate content for all or specific platforms
  async generateContent(topic, platform = 'all', options = {}) {
    moduleLogger.info(`Generating content for topic: ${topic}, platforms: ${platform}`);
    
    const results = {};
    const platforms = platform === 'all' 
      ? Object.keys(this.generators) 
      : [platform];
    
    // Classify the topic first
    let classification = { category: 'news' };
    try {
      classification = await this.classifier.classify({ title: topic });
    } catch (error) {
      moduleLogger.warn('Classification failed, using default category', { error: error.message });
    }
    
    const generateOptions = {
      ...options,
      category: classification.category,
    };
    
    for (const plat of platforms) {
      const generator = this.generators[plat];
      if (!generator) {
        moduleLogger.warn(`Unknown platform: ${plat}`);
        continue;
      }
      
      try {
        results[plat] = await generator.generate(topic, generateOptions);
      } catch (error) {
        moduleLogger.error(`Failed to generate content for ${plat}`, { error: error.message });
        results[plat] = {
          error: error.message,
          success: false,
        };
      }
    }
    
    return {
      timestamp: new Date().toISOString(),
      topic,
      classification,
      content: results,
    };
  }

  // Batch generate from hot trends
  async generateFromHotTrends(platform = 'all', maxTopics = 5) {
    moduleLogger.info(`Generating content from hot trends, max topics: ${maxTopics}`);
    
    const hotTrends = await this.captureHotTrends('all');
    const allTrends = [];
    
    // Collect all trends from all platforms
    for (const [plat, data] of Object.entries(hotTrends.platforms)) {
      const trends = data.trends || data.articles || [];
      trends.slice(0, Math.ceil(maxTopics / 4)).forEach(trend => {
        allTrends.push({
          ...trend,
          sourcePlatform: plat,
        });
      });
    }
    
    // Take top N trends
    const topTrends = allTrends
      .sort((a, b) => (b.heat || 0) - (a.heat || 0))
      .slice(0, maxTopics);
    
    // Generate content for each trend
    const results = [];
    for (const trend of topTrends) {
      try {
        const content = await this.generateContent(trend.title, platform);
        results.push({
          trend,
          content,
        });
      } catch (error) {
        moduleLogger.error(`Failed to generate content for trend: ${trend.title}`, { error: error.message });
      }
    }
    
    return {
      timestamp: new Date().toISOString(),
      totalTopics: topTrends.length,
      results,
    };
  }

  // Save content to file
  async saveContent(contentData, format = 'markdown') {
    const { output } = this.config;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    for (const [platform, content] of Object.entries(contentData.content)) {
      if (!content || content.error) continue;
      
      const dir = format === 'markdown' ? output.markdownDir : output.jsonDir;
      const fullDir = path.join(__dirname, '..', dir);
      
      try {
        await fs.mkdir(fullDir, { recursive: true });
        
        const filename = `${platform}-${content.title.replace(/[^\w\u4e00-\u9fa5]/g, '_').substring(0, 50)}-${timestamp}`;
        const ext = format === 'markdown' ? '.md' : '.json';
        const filepath = path.join(fullDir, filename + ext);
        
        const fileContent = format === 'markdown' 
          ? this.generators[platform].toMarkdown(content)
          : this.generators[platform].toJSON(content);
        
        await fs.writeFile(filepath, fileContent, 'utf-8');
        moduleLogger.info(`Content saved to: ${filepath}`);
      } catch (error) {
        moduleLogger.error(`Failed to save content for ${platform}`, { error: error.message });
      }
    }
  }

  // Start scheduled tasks
  startScheduler() {
    if (!this.scheduler) {
      throw new Error('Scheduler not initialized');
    }
    
    const { scheduler: schedulerConfig } = this.config;
    
    // Add hot trend capture job
    this.scheduler.addJob(
      'capture-hot-trends',
      schedulerConfig.hotTrendCron,
      async () => {
        moduleLogger.info('Scheduled job: capturing hot trends');
        await this.captureHotTrends('all');
      }
    );
    
    // Add content generation job
    this.scheduler.addJob(
      'generate-content',
      schedulerConfig.contentGenerationCron,
      async () => {
        moduleLogger.info('Scheduled job: generating content from hot trends');
        await this.generateFromHotTrends('all', 5);
      }
    );
    
    this.scheduler.startAll();
    moduleLogger.info('Scheduler started with jobs:', this.scheduler.getAllJobStatuses());
  }

  // Stop scheduler
  stopScheduler() {
    if (this.scheduler) {
      this.scheduler.stopAll();
      moduleLogger.info('Scheduler stopped');
    }
  }

  // Get status
  getStatus() {
    return {
      initialized: this.isInitialized,
      crawlers: Object.keys(this.crawlers),
      generators: Object.keys(this.generators),
      schedulerRunning: this.scheduler ? this.scheduler.isRunning : false,
      schedulerJobs: this.scheduler ? this.scheduler.getAllJobStatuses() : [],
    };
  }
}

// CLI entry point
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  const config = await loadConfig();
  const factory = new ContentFactory(config);
  await factory.initialize();
  
  switch (command) {
    case 'capture-hot': {
      const platform = args[1] || 'all';
      const useMock = args.includes('--mock');
      const result = await factory.captureHotTrends(platform, useMock);
      console.log(JSON.stringify(result, null, 2));
      break;
    }
    
    case 'generate-content': {
      const topic = args[1];
      const platform = args[2] || 'all';
      if (!topic) {
        console.error('Please provide a topic');
        process.exit(1);
      }
      const result = await factory.generateContent(topic, platform);
      console.log(JSON.stringify(result, null, 2));
      break;
    }
    
    case 'generate-from-hot': {
      const platform = args[1] || 'all';
      const maxTopics = parseInt(args[2] || '5', 10);
      const result = await factory.generateFromHotTrends(platform, maxTopics);
      console.log(JSON.stringify(result, null, 2));
      break;
    }
    
    case 'start-scheduler': {
      factory.startScheduler();
      moduleLogger.info('Scheduler running. Press Ctrl+C to stop.');
      // Keep process alive
      process.stdin.resume();
      break;
    }
    
    case 'status': {
      const status = factory.getStatus();
      console.log(JSON.stringify(status, null, 2));
      break;
    }
    
    default:
      console.log(`
Usage: node src/index.js <command> [options]

Commands:
  capture-hot [platform] [--mock]   Capture hot trends from platforms
  generate-content <topic> [platform]  Generate content for a topic
  generate-from-hot [platform] [max]   Generate content from hot trends
  start-scheduler                   Start the scheduled tasks
  status                            Show status

Platforms: weibo, zhihu, xiaohongshu, wechat, all
Generators: gongzhonghao, xiaohongshu, bilibili, zhihu, all
      `);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    logger.error('Application error', { error: error.message, stack: error.stack });
    process.exit(1);
  });
}
