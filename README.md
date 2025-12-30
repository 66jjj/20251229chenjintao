# 实时聊天室

一个基于 Socket.io 和 Express.js 的现代化实时聊天应用。

## 功能特性

- 🚀 实时消息传输
- 👥 多聊天室支持
- 🤖 **AI智能助手** - 与AI进行对话交流
- 👤 在线用户列表
- ⌨️ 输入状态提示
- 📱 响应式设计
- 🎨 现代化UI界面
- 🔐 用户身份验证
- 💬 AI对话历史记录

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务器

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

### 访问应用

打开浏览器访问 `http://localhost:3000`

## 技术栈

- **后端**: Node.js + Express.js + Socket.io
- **前端**: HTML5 + CSS3 + JavaScript (ES6+)
- **实时通信**: WebSocket (Socket.io)

## 项目结构

```
chat-app/
├── index.html      # 主页面
├── style.css       # 样式文件
├── script.js       # 前端逻辑
├── server.js       # 后端服务器
├── package.json    # 项目配置
└── README.md       # 说明文档
```

## 使用说明

1. 输入用户名并选择聊天室
2. 点击"进入聊天室"按钮
3. 开始聊天！

聊天室包括：
- **公共聊天室**: 所有用户的默认聊天室
- **技术交流**: 讨论技术相关话题
- **随便聊聊**: 随意聊天交流
- **AI助手 💬**: 与AI助手进行智能对话

## AI聊天功能

在AI助手聊天室中，你可以：
- 输入 `@AI 问题内容` 与AI对话
- AI会记住对话历史，支持上下文交流
- AI可以回答问题、提供建议、进行日常对话
- 支持的快捷指令：
  - `@AI 你好` - 向AI问好
  - `@AI 时间` - 查询当前时间
  - `@AI 天气` - 询问天气信息
  - `@AI 帮助` - 获取AI功能说明
  - `@AI 再见` - 结束对话

## 部署

### 使用 PM2 部署

```bash
npm install -g pm2
pm2 start server.js --name "chat-app"
```

### 使用 Docker

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

## 开发

### 添加新功能

1. 修改 `server.js` 添加后端逻辑
2. 修改 `script.js` 添加前端交互
3. 修改 `style.css` 更新样式
4. 修改 `index.html` 更新页面结构

### 环境变量

- `PORT`: 服务器端口 (默认: 3000)
- `NODE_ENV`: 环境模式 (development/production)

## 许可证

MIT License