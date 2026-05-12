# Teal AI Content Factory

🤖 一站式 AI 内容工厂 - 自动抓取热点，智能生成多平台内容

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)

## ✨ 功能特性

### 📊 热点抓取
- **微博热搜** - 实时抓取微博热门搜索榜单
- **知乎热榜** - 获取知乎全站热门问题
- **小红书关键词** - 小红书热门话题关键词
- **微信公众号热文** - 搜狗微信热门文章

### 🎨 内容生成
- **微信公众号** - 深度长文，专业排版
- **小红书** - 种草笔记，emoji 丰富
- **B站** - 视频脚本，分镜时间轴
- **知乎** - 问答形式，专业深度

### 🛠️ 技术特性
- **OpenAI 兼容** - 支持 OpenAI 及兼容 API
- **指数退避重试** - 自动重试失败请求
- **定时任务** - Cron 表达式调度
- **完善日志** - Winston 日志系统
- **内容分类** - 智能内容分类引擎
- **多格式输出** - Markdown + JSON

## 📦 安装

### 环境要求
- Node.js >= 18.0.0
- npm >= 9.0.0

### 快速开始

```bash
# 克隆或下载项目
cd teal-ai-content-factory

# 安装依赖
npm install

# 复制配置文件
cp config/config.example.js config/config.js

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的 API Key
```

## 🔧 配置

### API Key 配置

在 `.env` 文件中配置：

```env
# OpenAI API Key（必填）
OPENAI_API_KEY=sk-your-api-key-here

# OpenAI API Base URL（可选，用于兼容服务）
OPENAI_BASE_URL=https://api.openai.com/v1

# 使用的模型（可选）
OPENAI_MODEL=gpt-3.5-turbo

# 日志级别
LOG_LEVEL=info
```

### 配置文件说明

`config/config.js` 包含所有可配置项：

```javascript
export default {
  // OpenAI 配置
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL,
    model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 2000,
  },
  
  // 爬虫配置
  crawlers: {
    weibo: { enabled: true, maxItems: 20 },
    zhihu: { enabled: true, maxItems: 20 },
    xiaohongshu: { enabled: true, maxItems: 20 },
    wechat: { enabled: true, maxItems: 10 },
  },
  
  // 重试机制
  retry: {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 10000,
    factor: 2,
  },
  
  // 定时任务
  scheduler: {
    hotTrendCron: '0 */2 * * *',      // 每2小时
    contentGenerationCron: '0 9,15,21 * * *',  // 每天 9/15/21 点
    timezone: 'Asia/Shanghai',
  },
};
```

## 🚀 使用方法

### 命令行使用

#### 1. 抓取热点
```bash
# 抓取所有平台热点
npm start -- capture-hot

# 抓取指定平台热点
npm start -- capture-hot weibo
npm start -- capture-hot zhihu

# 使用模拟数据（无需网络）
npm start -- capture-hot all --mock
```

#### 2. 生成内容
```bash
# 为指定主题生成所有平台内容
npm start -- generate-content "AI人工智能的未来"

# 为指定主题生成单个平台内容
npm start -- generate-content "秋冬穿搭" xiaohongshu
npm start -- generate-content "如何学习编程" zhihu
```

#### 3. 从热点自动生成内容
```bash
# 从热点自动抓取并生成内容
npm start -- generate-from-hot

# 指定生成数量和平台
npm start -- generate-from-hot all 10
```

#### 4. 启动定时任务
```bash
# 启动定时任务调度器
npm start -- start-scheduler
```

#### 5. 查看状态
```bash
npm start -- status
```

### 代码中使用

```javascript
import ContentFactory from './src/index.js';
import config from './config/config.js';

// 初始化
const factory = new ContentFactory(config);
await factory.initialize();

// 抓取热点
const hotTrends = await factory.captureHotTrends('all');
console.log('热点数据:', hotTrends);

// 生成内容
const result = await factory.generateContent('AI技术', 'all');
console.log('生成结果:', result);

// 保存到文件
await factory.saveContent(result, 'markdown');
```

## ⏰ 定时任务设置

### Cron 表达式说明

```
*    *    *    *    *    *
┬    ┬    ┬    ┬    ┬    ┬
│    │    │    │    │    │
│    │    │    │    │    └ 星期几 (0 - 7) (0 或 7 是周日)
│    │    │    │    └───── 月份 (1 - 12)
│    │    │    └────────── 日期 (1 - 31)
│    │    └─────────────── 小时 (0 - 23)
│    └──────────────────── 分钟 (0 - 59)
└───────────────────────── 秒 (0 - 59, 可选)
```

### 常用 Cron 表达式

| 表达式 | 说明 |
|--------|------|
| `0 * * * *` | 每小时 |
| `0 */2 * * *` | 每2小时 |
| `0 9 * * *` | 每天上午9点 |
| `0 9,15,21 * * *` | 每天 9/15/21 点 |
| `0 9 * * 1-5` | 工作日上午9点 |
| `0 9 1 * *` | 每月1号上午9点 |

## ❓ 常见问题 FAQ

### Q1: 如何使用其他 OpenAI 兼容服务？
**A:** 修改 `.env` 中的 `OPENAI_BASE_URL` 即可：
```env
OPENAI_BASE_URL=https://your-custom-endpoint/v1
```

### Q2: 爬虫被反爬了怎么办？
**A:** 
- 系统内置了重试机制和 Mock 数据回退
- 可以增加 `initialDelayMs` 降低请求频率
- 实际生产环境建议使用代理 IP

### Q3: 如何自定义内容生成的风格？
**A:** 修改对应 Generator 中的 System Prompt，例如 `src/generators/xiaohongshu.js` 中的 `systemPrompt` 变量。

### Q4: 生成的内容会保存到哪里？
**A:** 默认保存在 `output/` 目录下：
- `output/markdown/` - Markdown 格式文件
- `output/json/` - JSON 格式文件

### Q5: 如何添加新的内容平台？
**A:** 
1. 在 `src/generators/` 下创建新的 generator
2. 在 `src/index.js` 中注册新的 generator
3. 遵循现有 Generator 的接口规范

### Q6: 遇到 "API Key 无效" 错误？
**A:** 
- 检查 `.env` 中的 `OPENAI_API_KEY` 是否正确
- 确认 API Key 是否有足够的额度
- 检查网络连接是否正常

### Q7: 如何调整日志级别？
**A:** 在 `.env` 中设置：
```env
LOG_LEVEL=debug  # debug, info, warn, error
```

## 📁 项目结构

```
teal-ai-content-factory/
├── skill.json              # Skill 清单
├── README.md               # 项目文档
├── SKILL.md                # Skill 使用指南
├── .gitignore              # Git 忽略文件
├── package.json            # 项目依赖
├── .env.example            # 环境变量示例
├── src/
│   ├── index.js            # 入口文件
│   ├── crawlers/           # 热点爬虫
│   │   ├── weibo.js
│   │   ├── zhihu.js
│   │   ├── xiaohongshu.js
│   │   └── wechat.js
│   ├── generators/         # 内容生成器
│   │   ├── gongzhonghao.js
│   │   ├── xiaohongshu.js
│   │   ├── bilibili.js
│   │   └── zhihu.js
│   ├── classifier.js       # 内容分类
│   ├── scheduler.js        # 定时调度
│   ├── retry.js            # 重试机制
│   └── logger.js           # 日志系统
├── config/
│   └── config.example.js   # 配置示例
├── tests/                  # 测试用例
├── logs/                   # 日志文件
└── output/                 # 输出目录
    ├── markdown/
    └── json/
```

## 🧪 测试

```bash
# 运行所有测试
npm test

# 运行特定测试
node --test tests/crawlers.test.js
node --test tests/generators.test.js
node --test tests/retry.test.js
```

## 🔄 Git 使用

```bash
# 初始化仓库
git init
git add .
git commit -m "feat: 热点抓取、内容分类、多平台生成、异常恢复机制"
git tag v1.0.0
```

## 📝 更新日志

### v1.0.0 (2024)
- ✅ 四大平台热点抓取
- ✅ 四大平台内容生成
- ✅ 智能内容分类
- ✅ 指数退避重试机制
- ✅ Cron 定时任务
- ✅ 完善的日志系统
- ✅ OpenAI 兼容 API
- ✅ 完整的测试用例

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🌟 相关链接

- [OpenAI API 文档](https://platform.openai.com/docs)
- [Node.js Cron 文档](https://github.com/kelektiv/node-cron)
- [Winston 日志文档](https://github.com/winstonjs/winston)

---

💡 **提示**: 这是一个演示项目，实际使用时请根据目标网站的 robots.txt 和使用条款合理使用爬虫功能。
