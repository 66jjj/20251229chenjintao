const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.static(path.join(__dirname)));
app.use(express.json());

const rooms = {};
const users = {};

// AI对话历史记录（每个用户独立）
const aiChatHistory = {};

// 创建上传目录
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);

  socket.on('join-room', ({ username, room }) => {
    socket.username = username;
    socket.room = room;

    socket.join(room);

    if (!rooms[room]) {
      rooms[room] = [];
    }

    rooms[room].push({
      id: socket.id,
      username: username,
      joinTime: new Date()
    });

    users[socket.id] = { username, room };

    io.to(room).emit('user-list', rooms[room]);
    
    io.to(room).emit('chat-message', {
      type: 'system',
      message: `${username} 加入了聊天室`,
      timestamp: new Date()
    });

    socket.emit('join-success', { room, username });
  });

  socket.on('chat-message', (messageData) => {
    const message = {
      ...messageData,
      timestamp: new Date(),
      sender: socket.username
    };

    // 如果是AI聊天室且消息包含@AI，则生成AI回复
    if (socket.room === 'ai' && (messageData.message.includes('@AI') || messageData.message.includes('@ai'))) {
      // 先发送用户消息
      io.to(socket.room).emit('chat-message', message);
      
      // 生成AI回复
      generateAIResponse(socket.username, messageData.message, (aiResponse) => {
        setTimeout(() => {
          const aiMessage = {
            type: 'ai',
            message: aiResponse,
            timestamp: new Date(),
            sender: 'AI助手'
          };
          io.to(socket.room).emit('chat-message', aiMessage);
        }, 1500);
      });
    } else {
      io.to(socket.room).emit('chat-message', message);
    }
  });

  socket.on('typing', () => {
    socket.to(socket.room).emit('user-typing', socket.username);
  });

  socket.on('stop-typing', () => {
    socket.to(socket.room).emit('user-stop-typing', socket.username);
  });

  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);
    
    if (users[socket.id]) {
      const { username, room } = users[socket.id];
      
      if (rooms[room]) {
        rooms[room] = rooms[room].filter(user => user.id !== socket.id);
        
        io.to(room).emit('user-list', rooms[room]);
        io.to(room).emit('chat-message', {
          type: 'system',
          message: `${username} 离开了聊天室`,
          timestamp: new Date()
        });
      }
      
      delete users[socket.id];
    }
  });
});

// AI回复生成函数
function generateAIResponse(username, userMessage, callback) {
  console.log(`AI收到消息: ${userMessage}`);
  
  const message = userMessage.toLowerCase().replace(/@ai/g, '').trim();
  let response = '';
  
  // 问候语
  if (message.includes('你好') || message.includes('hi') || message.includes('hello')) {
    response = `你好 ${username}！我是AI助手，很高兴为您服务！我可以帮你：
💬 日常对话 - 聊天交流
📅 时间日期 - 查询时间信息
🎲 随机笑话 - 讲个笑话
🔢 数学计算 - 简单数学运算
🌐 简单翻译 - 中英文互译
📰 今日新闻 - 最新资讯
🎬 电影推荐 - 电影建议
🍔 美食推荐 - 美食建议
❓ 知识问答 - 回答问题

试试输入：@AI 笑话、@AI 计算 1+1、@AI 翻译 hello`;
  }
  // 时间功能
  else if (message.includes('时间') || message.includes('几点') || message.includes('日期')) {
    const now = new Date();
    response = `📅 现在时间：${now.toLocaleString('zh-CN')}
📆 今天是：${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日
⏰ 星期：${['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][now.getDay()]}`;
  }
  // 笑话功能
  else if (message.includes('笑话') || message.includes('讲个笑话')) {
    const jokes = [
      "🎭 程序员的笑话：为什么程序员总是分不清万圣节和圣诞节？因为 Oct 31 = Dec 25！",
      "😄 老师问：小明，你的梦想是什么？小明：不上班！老师：...你给我出去！",
      "🐼 问：熊猫最大的愿望是什么？答：拍一张彩色照片！",
      "🤖 为什么机器人不喜欢下雨天？因为它会短路！",
      "🍗 医生对病人说：你需要多吃蔬菜。病人：可是我是食肉动物啊！"
    ];
    response = jokes[Math.floor(Math.random() * jokes.length)];
  }
  // 数学计算
  else if (message.includes('计算') || message.match(/\d+[\+\-\*\/]\d+/)) {
    const mathMatch = message.match(/\d+[\+\-\*\/]\d+/g);
    if (mathMatch) {
      try {
        const result = eval(mathMatch[0]);
        response = `🔢 计算：${mathMatch[0]} = ${result}`;
      } catch (e) {
        response = '❌ 计算错误，请输入正确的数学表达式';
      }
    } else {
      response = '🔢 请输入数学表达式，例如：@AI 计算 1+1 或 2*3';
    }
  }
  // 翻译功能
  else if (message.includes('翻译') || message.includes('translate')) {
    if (message.includes('hello')) {
      response = '🌐 "hello" 翻译成中文是：你好';
    } else if (message.includes('你好')) {
      response = '🌐 "你好" 翻译成英文是：hello';
    } else if (message.includes('thank you')) {
      response = '🌐 "thank you" 翻译成中文是：谢谢';
    } else if (message.includes('谢谢')) {
      response = '🌐 "谢谢" 翻译成英文是：thank you';
    } else {
      response = '🌐 我可以进行简单的中英文互译。例如：@AI 翻译 hello 或 @AI 翻译 谢谢';
    }
  }
  // 新闻功能
  else if (message.includes('新闻') || message.includes('资讯')) {
    response = `📰 今日AI推荐资讯：
🚀 科技：人工智能技术持续突破，AI助手越来越智能
🌍 国际：全球科技合作项目不断增多
💡 创新：新兴技术改变生活方式
🎮 娱乐：数字化娱乐体验升级

（注：这是模拟新闻演示）`;
  }
  // 电影推荐
  else if (message.includes('电影') || message.includes('影片')) {
    const movies = [
      "🎬 推荐：《星际穿越》- 科幻巨作，探索宇宙奥秘",
      "🎭 推荐：《肖申克的救赎》- 经典励志，感人至深",
      "🤖 推荐：《钢铁侠》- 超级英雄，科技与正义",
      "🎪 推荐：《盗梦空间》- 悬疑烧脑，想象力无限",
      "💕 推荐：《泰坦尼克号》- 爱情经典，永恒浪漫"
    ];
    response = movies[Math.floor(Math.random() * movies.length)];
  }
  // 美食推荐
  else if (message.includes('美食') || message.includes('吃饭') || message.includes('菜')) {
    const foods = [
      "🍔 推荐：经典汉堡 - 丰富多汁，美味可口",
      "🍜 推荐：拉面 - 日式经典，汤鲜面滑",
      "🍕 推荐：意大利披萨 - 奶香浓郁，料足味美",
      "🥗 推荐：凯撒沙拉 - 清爽健康，营养均衡",
      "🍱 推荐：日式便当 - 色彩丰富，精致美味"
    ];
    response = foods[Math.floor(Math.random() * foods.length)];
  }
  // 知识问答
  else if (message.includes('什么是') || message.includes('为什么') || message.includes('怎么')) {
    if (message.includes('ai')) {
      response = '🤖 AI（人工智能）是计算机科学的一个分支，致力于创建能够执行通常需要人类智能的任务的系统。';
    } else if (message.includes('编程')) {
      response = '💻 编程是编写计算机程序的过程，使用特定的编程语言来告诉计算机如何执行特定任务。';
    } else {
      response = '🤔 这是一个很有趣的问题！我可以回答各种知识性问题，请尝试询问具体的主题，比如：@AI 什么是AI、@AI 什么是编程等。';
    }
  }
  // 天气
  else if (message.includes('天气')) {
    response = '🌤️ 对不起，我无法获取实时天气数据。建议您查看天气应用或网站了解最新天气信息。不过我可以告诉您：记得根据天气变化增减衣物，注意健康！';
  }
  // 再见
  else if (message.includes('再见') || message.includes('拜拜') || message.includes('bye')) {
    response = `👋 再见 ${username}！感谢与我交流，期待下次见面！祝你一天愉快！😊`;
  }
  // 帮助
  else if (message.includes('帮助') || message.includes('help') || message.includes('功能')) {
    response = `🚀 AI助手功能大全：

💬 **聊天功能**
- 日常对话交流
- 情感支持和陪伴

📅 **时间服务**
- 查询当前时间
- 日期信息

🎲 **娱乐功能**
- 讲笑话放松心情
- 电影推荐
- 美食推荐

🔢 **计算服务**
- 简单数学运算
- 支持加减乘除

🌐 **翻译服务**
- 中英文简单互译

📰 **资讯服务**
- 模拟新闻资讯

❓ **知识问答**
- 回答各类问题
- 提供学习帮助

使用方法：@AI + 功能关键词
例如：@AI 笑话、@AI 时间、@AI 计算 2+3`;
  }
  // 默认回复
  else {
    response = `你好 ${username}！我是AI助手，收到了你的消息。我有很多功能：

🎯 快捷指令：
• @AI 笑话 - 听个笑话
• @AI 时间 - 查看时间
• @AI 计算 1+1 - 数学运算
• @AI 翻译 hello - 翻译服务
• @AI 新闻 - 查看资讯
• @AI 电影 - 电影推荐
• @AI 美食 - 美食推荐
• @AI 帮助 - 查看所有功能

试试这些功能吧！`;
  }
  
  console.log(`AI回复: ${response}`);
  callback(response);
}

// AI聊天API端点
app.post('/api/ai-chat', async (req, res) => {
  const { username, message } = req.body;
  
  if (!username || !message) {
    return res.status(400).json({ error: '用户名和消息不能为空' });
  }
  
  generateAIResponse(username, message, (response) => {
    res.json({ 
      success: true, 
      message: response,
      timestamp: new Date()
    });
  });
});

// 文件上传API (简化版本)
app.post('/upload', express.raw({ type: '*/*', limit: '5mb' }), (req, res) => {
  try {
    const filename = `upload_${Date.now()}_${Math.round(Math.random() * 1E9)}`;
    const filepath = path.join(uploadDir, filename);
    
    fs.writeFileSync(filepath, req.body);
    
    res.json({
      success: true,
      filename: filename,
      originalName: 'uploaded_file',
      size: req.body.length,
      url: `/uploads/${filename}`
    });
  } catch (error) {
    res.status(500).json({ error: '文件上传失败' });
  }
});

// 提供上传文件的静态访问
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 聊天室API
app.get('/api/rooms', (req, res) => {
  res.json({
    rooms: [
      { id: 'general', name: '公共聊天室', description: '所有用户的交流空间' },
      { id: 'tech', name: '技术交流', description: '编程技术讨论' },
      { id: 'random', name: '随便聊聊', description: '日常闲聊' },
      { id: 'ai', name: 'AI助手', description: '与AI智能对话' }
    ]
  });
});

// 获取在线用户统计
app.get('/api/stats', (req, res) => {
  const totalUsers = Object.keys(users).length;
  const roomStats = {};
  
  Object.keys(rooms).forEach(roomId => {
    roomStats[roomId] = rooms[roomId].length;
  });
  
  res.json({
    totalUsers,
    roomStats,
    timestamp: new Date()
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`聊天服务器运行在端口 ${PORT}`);
  console.log(`功能包括：实时聊天、AI助手、文件分享、多媒体支持`);
});