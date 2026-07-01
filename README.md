# Dify AI 聊天助手 🤖

基于 **Dify API** 和 **React + Vite** 构建的智能聊天机器人，支持流式对话、多轮会话管理和历史记录。

## ✨ 功能特性

- **流式对话** — 基于 SSE (Server-Sent Events) 实时逐字输出 AI 回复
- **多轮会话** — 自动保存 conversation_id，支持上下文连续对话
- **会话管理** — 创建新对话、切换历史会话、删除会话
- **历史消息** — 加载会话的历史聊天记录
- **现代 UI** — 渐变色气泡、动画效果、响应式布局
- **错误处理** — 网络异常捕获与友好提示

## 🚀 快速开始

```bash
# 克隆仓库
git clone git@github.com:Lieeyun/aibot.git
cd dify-chatbot

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 生产构建
npm run build
```

## 📁 项目结构

```
dify-chatbot/
├── src/
│   ├── services/
│   │   └── difyApi.js              # Dify API 服务层
│   ├── components/
│   │   ├── ChatWindow.jsx/css       # 主聊天窗口
│   │   ├── ChatMessage.jsx/css      # 消息气泡组件
│   │   ├── ChatInput.jsx/css        # 输入框组件
│   │   └── ConversationList.jsx/css # 会话侧边栏
│   ├── App.jsx                      # 应用入口
│   ├── App.css                      # 全局样式
│   ├── index.css                    # 基础样式
│   └── main.jsx                     # React 挂载点
├── index.html
├── package.json
└── vite.config.js
```

## 🔌 API 接口

项目使用 Dify 对话应用 API：

| 接口 | 方法 | 说明 |
|------|------|------|
| `/chat-messages` | POST | 发送对话消息（阻塞/流式） |
| `/conversations` | GET | 获取会话列表 |
| `/messages` | GET | 获取会话历史消息 |
| `/conversations/:id` | DELETE | 删除会话 |
| `/parameters` | GET | 获取应用参数 |

## 🛠️ 技术栈

- **React 19** — UI 框架
- **Vite** — 构建工具
- **Dify API v1** — AI 对话后端
- **SSE (Server-Sent Events)** — 流式响应

## 📝 使用说明

1. 在输入框中输入问题，按 `Enter` 发送
2. 使用 `Shift + Enter` 可以换行
3. 左侧边栏可以管理历史对话
4. 点击 "新对话" 开始全新会话
5. 选择历史会话可以继续之前的对话

## 📄 License

MIT
