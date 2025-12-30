document.addEventListener('DOMContentLoaded', () => {
    const loginContainer = document.getElementById('login-container');
    const chatContainer = document.getElementById('chat-container');
    const loginForm = document.getElementById('login-form');
    const messageForm = document.getElementById('message-form');
    const messageInput = document.getElementById('message-input');
    const messages = document.getElementById('messages');
    const users = document.getElementById('users');
    const currentRoom = document.getElementById('current-room');
    const userInfo = document.getElementById('user-info');
    const userCount = document.getElementById('user-count');
    const logoutBtn = document.getElementById('logout-btn');
    const typingIndicator = document.getElementById('typing-indicator');
    const typingText = document.getElementById('typing-text');
    const emojiBtn = document.getElementById('emoji-btn');
    const emojiPicker = document.getElementById('emoji-picker');
    const fileUpload = document.getElementById('file-upload');
    const voiceBtn = document.getElementById('voice-btn');

    let socket;
    let username;
    let room;
    let typingTimer;
    let isRecording = false;

    // 登录处理
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        username = document.getElementById('username').value.trim();
        room = document.getElementById('room').value;

        if (username) {
            connectToChat();
        }
    });

    // 表情功能
    emojiBtn.addEventListener('click', () => {
        emojiPicker.classList.toggle('hidden');
    });

    // 点击表情
    document.querySelectorAll('.emoji-item').forEach(item => {
        item.addEventListener('click', () => {
            const emoji = item.textContent;
            messageInput.value += emoji;
            messageInput.focus();
            emojiPicker.classList.add('hidden');
        });
    });

    // 点击其他地方关闭表情选择器
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#emoji-btn') && !e.target.closest('#emoji-picker')) {
            emojiPicker.classList.add('hidden');
        }
    });

    // 文件上传
    fileUpload.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            await uploadFile(file);
        }
    });

    // 语音录制
    voiceBtn.addEventListener('click', () => {
        if (!isRecording) {
            startRecording();
        } else {
            stopRecording();
        }
    });

    function connectToChat() {
        socket = io();
        
        socket.emit('join-room', { username, room });

        socket.on('join-success', ({ room: joinedRoom, username: joinedUsername }) => {
            loginContainer.classList.add('hidden');
            chatContainer.classList.remove('hidden');
            
            const roomNames = {
                'general': '公共聊天室',
                'tech': '技术交流',
                'random': '随便聊聊',
                'ai': 'AI助手 💬'
            };
            
            currentRoom.textContent = roomNames[joinedRoom] || joinedRoom;
            userInfo.textContent = `欢迎, ${joinedUsername}`;
            
            let welcomeMessage = `欢迎来到 ${roomNames[joinedRoom] || joinedRoom}`;
            if (joinedRoom === 'ai') {
                welcomeMessage += '\n💡 提示：输入 @AI 或直接以 @ai 开头与AI助手对话';
            }
            addSystemMessage(welcomeMessage);
        });

        socket.on('chat-message', (message) => {
            displayMessage(message);
        });

        socket.on('user-list', (userList) => {
            updateUserList(userList);
        });

        socket.on('user-typing', (typingUsername) => {
            if (typingUsername !== username) {
                typingText.textContent = `${typingUsername} 正在输入...`;
                typingIndicator.style.display = 'block';
            }
        });

        socket.on('user-stop-typing', () => {
            typingIndicator.style.display = 'none';
        });

        socket.on('disconnect', () => {
            addSystemMessage('与服务器断开连接，请刷新页面重试');
        });
    }

    function displayMessage(message) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message');
        
        if (message.type === 'system') {
            messageDiv.classList.add('system');
            messageDiv.innerHTML = `
                <div class="message-content">
                    <div class="message-text">${message.message}</div>
                </div>
            `;
        } else if (message.type === 'ai') {
            messageDiv.classList.add('ai');
            const time = new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });
            messageDiv.innerHTML = `
                <div class="message-content">
                    <div class="message-header">
                        ${message.sender}
                        <span class="ai-badge">AI</span>
                    </div>
                    <div class="message-text">${message.message}</div>
                    <div class="message-header">${time}</div>
                </div>
            `;
        } else if (message.type === 'file') {
            const isOwn = message.sender === username;
            messageDiv.classList.add(isOwn ? 'own' : 'other', 'file');
            
            const time = new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            messageDiv.innerHTML = `
                <div class="message-content">
                    ${!isOwn ? `<div class="message-header">${message.sender}</div>` : ''}
                    <div class="message-text">${message.message || '发送了一个文件'}</div>
                    <div class="file-info">
                        <div class="file-icon">📎</div>
                        <div class="file-details">
                            <div class="file-name">${message.fileName}</div>
                            <div class="file-size">${formatFileSize(message.fileSize)}</div>
                        </div>
                        <button onclick="window.open('${message.fileUrl}', '_blank')">查看</button>
                    </div>
                    <div class="message-header">${time}</div>
                </div>
            `;
        } else if (message.type === 'media') {
            const isOwn = message.sender === username;
            messageDiv.classList.add(isOwn ? 'own' : 'other', 'media');
            
            const time = new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            let mediaHtml = '';
            if (message.fileType.startsWith('image/')) {
                mediaHtml = `<img src="${message.fileUrl}" alt="${message.fileName}">`;
            } else if (message.fileType.startsWith('video/')) {
                mediaHtml = `<video controls><source src="${message.fileUrl}" type="${message.fileType}"></video>`;
            } else if (message.fileType.startsWith('audio/')) {
                mediaHtml = `<audio controls><source src="${message.fileUrl}" type="${message.fileType}"></audio>`;
            }
            
            messageDiv.innerHTML = `
                <div class="message-content">
                    ${!isOwn ? `<div class="message-header">${message.sender}</div>` : ''}
                    <div class="message-text">${message.message || '分享了一个媒体文件'}</div>
                    <div class="media-content">
                        ${mediaHtml}
                    </div>
                    <div class="message-header">${time}</div>
                </div>
            `;
        } else {
            const isOwn = message.sender === username;
            messageDiv.classList.add(isOwn ? 'own' : 'other');
            
            const time = new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            messageDiv.innerHTML = `
                <div class="message-content">
                    ${!isOwn ? `<div class="message-header">${message.sender}</div>` : ''}
                    <div class="message-text">${message.message}</div>
                    <div class="message-header">${time}</div>
                </div>
            `;
        }
        
        messages.appendChild(messageDiv);
        messages.scrollTop = messages.scrollHeight;
    }

    function addSystemMessage(text) {
        displayMessage({
            type: 'system',
            message: text,
            timestamp: new Date()
        });
    }

    function updateUserList(userList) {
        users.innerHTML = '';
        userCount.textContent = userList.length;
        
        userList.forEach(user => {
            const li = document.createElement('li');
            const displayName = user.username === username ? `${user.username} (我)` : user.username;
            
            // 在AI聊天室中特殊处理用户列表
            if (room === 'ai') {
                li.innerHTML = `
                    <div class="status-indicator" style="background: #4caf50;"></div>
                    <span>${displayName}</span>
                `;
            } else {
                li.innerHTML = `
                    <div class="status-indicator"></div>
                    <span>${displayName}</span>
                `;
            }
            users.appendChild(li);
        });
        
        // 在AI聊天室中添加AI助手到用户列表
        if (room === 'ai') {
            const aiLi = document.createElement('li');
            aiLi.innerHTML = `
                <div class="status-indicator" style="background: linear-gradient(135deg, #667eea, #764ba2);"></div>
                <span>AI助手 <span class="ai-badge">在线</span></span>
            `;
            users.appendChild(aiLi);
            userCount.textContent = userList.length + 1;
        }
    }

    // 发送消息
    messageForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const messageText = messageInput.value.trim();
        if (messageText) {
            socket.emit('chat-message', { message: messageText });
            messageInput.value = '';
            
            socket.emit('stop-typing');
        }
    });

    // 输入状态提示
    messageInput.addEventListener('input', () => {
        if (room !== 'ai') {
            socket.emit('typing');
            
            clearTimeout(typingTimer);
            typingTimer = setTimeout(() => {
                socket.emit('stop-typing');
            }, 1000);
        }
    });

    // 退出聊天室
    logoutBtn.addEventListener('click', () => {
        if (socket) {
            socket.disconnect();
        }
        chatContainer.classList.add('hidden');
        loginContainer.classList.remove('hidden');
        messages.innerHTML = '';
        users.innerHTML = '';
        document.getElementById('username').value = username;
    });

    // 文件上传函数
    async function uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            if (result.success) {
                const fileType = file.type.split('/')[0];
                const messageType = fileType === 'image' || fileType === 'video' || fileType === 'audio' ? 'media' : 'file';
                
                const fileMessage = {
                    type: messageType,
                    fileName: result.originalName,
                    fileSize: result.size,
                    fileUrl: result.url,
                    fileType: file.type,
                    timestamp: new Date(),
                    sender: username
                };
                
                socket.emit('chat-message', fileMessage);
            } else {
                addSystemMessage('文件上传失败');
            }
        } catch (error) {
            addSystemMessage('文件上传出错：' + error.message);
        }
    }

    // 格式化文件大小
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // 语音录制功能
    let mediaRecorder;
    let audioChunks = [];

    async function startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            
            mediaRecorder.addEventListener('dataavailable', event => {
                audioChunks.push(event.data);
            });
            
            mediaRecorder.addEventListener('stop', () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
                const audioFile = new File([audioBlob], `voice_${Date.now()}.wav`, { type: 'audio/wav' });
                uploadFile(audioFile);
            });
            
            mediaRecorder.start();
            isRecording = true;
            voiceBtn.textContent = '⏹️';
            voiceBtn.style.background = '#ff4444';
            
            addSystemMessage('正在录音...');
        } catch (error) {
            addSystemMessage('无法访问麦克风：' + error.message);
        }
    }

    function stopRecording() {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop();
            mediaRecorder.stream.getTracks().forEach(track => track.stop());
            isRecording = false;
            voiceBtn.textContent = '🎤';
            voiceBtn.style.background = '';
            
            addSystemMessage('录音已发送');
        }
    }

    // 页面关闭时断开连接
    window.addEventListener('beforeunload', () => {
        if (socket) {
            socket.disconnect();
        }
    });
});