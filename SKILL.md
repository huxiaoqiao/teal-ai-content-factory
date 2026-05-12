# Teal AI Content Factory Skill

AI Content Factory - 自动抓取热点并生成多平台内容

## 快速开始

### 前置要求
- Node.js >= 18.0.0
- OpenAI API Key（或兼容的 API 服务）

### 安装
```bash
cd teal-ai-content-factory
npm install
cp config/config.example.js config/config.js
cp .env.example .env
# 编辑 .env，填入 OPENAI_API_KEY
```

## 命令列表

### capture-hot
抓取各平台热点

**用法:**
```
capture-hot [platform]
```

**参数:**
- `platform` - 平台名称，可选值: `weibo`, `zhihu`, `xiaohongshu`, `wechat`, `all`（默认）

**示例:**
```bash
# 抓取所有平台热点
npm start -- capture-hot

# 只抓取微博热搜
npm start -- capture-hot weibo

# 使用模拟数据（无需网络）
npm start -- capture-hot all --mock
```

### generate-content
为指定主题生成内容

**用法:**
```
generate-content <topic> [platform]
```

**参数:**
- `topic` - 要生成内容的主题（必填）
- `platform` - 目标平台，可选值: `gongzhonghao`, `xiaohongshu`, `bilibili`, `zhihu`, `all`（默认）

**示例:**
```bash
# 为主题生成所有平台内容
npm start -- generate-content "AI人工智能的未来发展"

# 只为小红书生成内容
npm start -- generate-content "秋冬穿搭技巧" xiaohongshu

# 只为知乎生成问答
npm start -- generate-content "如何学习编程" zhihu
```

### generate-from-hot
从热点自动抓取并生成内容

**用法:**
```
generate-from-hot [platform] [maxTopics]
```

**参数:**
- `platform` - 生成内容的平台（默认 all）
- `maxTopics` - 生成的主题数量（默认 5）

**示例:**
```bash
# 自动从热点生成5个主题的内容
npm start -- generate-from-hot

# 生成10个主题，只为公众号
npm start -- generate-from-hot gongzhonghao 10
```

### start-scheduler
启动定时任务调度器

**用法:**
```
start-scheduler
```

**说明:**
- 每2小时自动抓取一次热点
- 每天9点、15点、21点自动生成内容
- 按 Ctrl+C 停止调度器

**示例:**
```bash
npm start -- start-scheduler
```

### status
查看系统状态

**用法:**
```
status
```

**示例:**
```bash
npm start -- status
```

## 配置说明

### 环境变量 (.env)
```env
OPENAI_API_KEY=sk-xxx                    # OpenAI API Key（必填）
OPENAI_BASE_URL=https://api.openai.com/v1  # API 端点（可选）
OPENAI_MODEL=gpt-3.5-turbo              # 模型名称（可选）
LOG_LEVEL=info                           # 日志级别（可选）
```

### 定时任务配置
在 `config/config.js` 中修改:
```javascript
scheduler: {
  hotTrendCron: '0 */2 * * *',           // 热点抓取频率
  contentGenerationCron: '0 9,15,21 * * *',  // 内容生成时间
  timezone: 'Asia/Shanghai',
}
```

## 输出格式

### Markdown 输出
- 路径: `output/markdown/`
- 适合直接发布或二次编辑

### JSON 输出
- 路径: `output/json/`
- 包含完整元数据（标题、分类、标签、时间戳等）

## 支持平台

### 热点抓取
| 平台 | 状态 | 说明 |
|------|------|------|
| 微博热搜 | ✅ | 支持 Mock 回退 |
| 知乎热榜 | ✅ | 支持 Mock 回退 |
| 小红书热词 | ✅ | 支持 Mock 回退 |
| 微信公众号热文 | ✅ | 支持 Mock 回退 |

### 内容生成
| 平台 | 格式类型 | 特点 |
|------|----------|------|
| 微信公众号 | 长文 | 深度、专业、结构化 |
| 小红书 | 笔记 | 种草、emoji 丰富、标签化 |
| B站 | 视频脚本 | 分镜、时间轴、弹幕设计 |
| 知乎 | 问答 | 专业、有深度、论点清晰 |

## 使用技巧

1. **先测试 Mock 模式**: 使用 `--mock` 参数快速测试流程
2. **调整重试参数**: 网络不稳定时增加 `maxRetries`
3. **自定义 Prompt**: 修改 `src/generators/` 下的 system prompt 调整风格
4. **查看日志**: `logs/combined.log` 查看详细运行日志

## 故障排除

### 问题: API 调用失败
**解决:**
- 检查 API Key 是否正确
- 检查网络连接
- 查看 `logs/error.log` 获取详细错误

### 问题: 爬虫返回空数据
**解决:**
- 目标网站可能有反爬机制
- 系统会自动回退到 Mock 数据
- 可手动调用 `getMockData()` 获取演示数据

### 问题: 定时任务不执行
**解决:**
- 检查 Cron 表达式是否正确
- 确认时区设置为 `Asia/Shanghai`
- 查看日志确认任务是否注册

## 代码示例

### 在代码中使用
```javascript
import ContentFactory from './src/index.js';
import config from './config/config.js';

async function main() {
  const factory = new ContentFactory(config);
  await factory.initialize();
  
  // 抓取热点
  const trends = await factory.captureHotTrends('weibo');
  console.log(trends);
  
  // 生成内容
  const result = await factory.generateContent('AI技术', 'xiaohongshu');
  console.log(result);
  
  // 保存
  await factory.saveContent(result, 'markdown');
}

main();
```

## 注意事项

⚠️ **重要提示**
- 请合理使用爬虫功能，遵守目标网站的 robots.txt
- 注意 API 调用频率，避免触发限流
- 生成内容仅供参考，发布前请人工审核
- 建议在生产环境使用代理 IP 池

## 更多信息

- 详细文档: [README.md](./README.md)
- 配置示例: [config.example.js](./config/config.example.js)
- 测试用例: [tests/](./tests/)
