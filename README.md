# NeverForget - 智能备忘录

一个简洁优雅的智能备忘录应用，支持 AI 智能解析自然语言创建任务。

## ✨ 特性

- 🤖 **AI 智能解析** - 用自然语言描述任务，AI 自动解析并创建
- 📅 **日历视图** - 直观的月视图和周视图管理任务
- 🌙 **深色模式** - 支持浅色/深色主题切换
- 💾 **本地存储** - 所有数据存储在浏览器本地，保护隐私
- 📤 **数据备份** - 支持导出/导入 JSON 备份文件
- 📎 **附件支持** - 支持添加文件附件到任务
- 🎉 **完成庆祝** - 完成任务时有庆祝动画

## 🚀 在线使用

访问 [https://your-vercel-url.vercel.app](https://your-vercel-url.vercel.app) 即可使用

## 🛠️ 本地开发

```bash
# 克隆项目
git clone https://github.com/yourusername/neverforget.git
cd neverforget

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000 查看应用

## 📋 使用说明

### AI 任务创建

在输入框中用自然语言描述你的任务，例如：
- "明天下午3点和张三开会"
- "下周一生成月度报告"
- "每天晚上8点提醒我给植物浇水"

### 数据备份

1. 点击右上角设置图标
2. 在"数据管理"区域点击"导出备份"
3. 保存生成的 JSON 文件

### 数据恢复

1. 点击右上角设置图标
2. 在"数据管理"区域点击"导入恢复"
3. 选择之前备份的 JSON 文件

### AI API 配置

1. 点击右上角设置图标
2. 选择 AI 提供商（支持 OpenAI、DeepSeek、月之暗面等）
3. 输入你的 API Key
4. 点击"测试连接"验证配置

## 🔒 隐私说明

- 所有任务数据存储在浏览器本地（IndexedDB）
- API Key 仅保存在本地，不会上传到任何服务器
- 支持完全离线使用（除 AI 功能外）

## 🏗️ 技术栈

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Zustand（状态管理）
- idb-keyval（本地存储）

## 📄 开源协议

MIT License
