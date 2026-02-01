// 渲染进程主逻辑
document.addEventListener('DOMContentLoaded', () => {
    // ========== 全局状态和DOM元素 ==========
    const { ipcRenderer } = require('electron');
    let currentPaperDir = '';
    let papers = [];
    let currentEditingPaper = null;

    // ========== 1. 标签页切换功能 ==========
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');
            // 更新按钮状态
            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            // 更新内容区状态
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === tabId) {
                    content.classList.add('active');
                }
            });
        });
    });

    // ========== 2. 论文管理模块 ==========
    const selectDirBtn = document.getElementById('selectDirBtn');
    const currentDirEl = document.getElementById('currentDir');
    const paperListEl = document.getElementById('paperList');
    const paperFilterInput = document.getElementById('paperFilter');
    const tagFilterSelect = document.getElementById('tagFilter');

    // 选择文件夹
    selectDirBtn.addEventListener('click', async () => {
        const dirPath = await ipcRenderer.invoke('select-dir');
        if (dirPath) {
            currentPaperDir = dirPath;
            currentDirEl.textContent = `当前文件夹: ${dirPath}`;
            loadPapers(dirPath);
        }
    });

    // 加载论文列表
    async function loadPapers(dirPath) {
        const files = await ipcRenderer.invoke('read-dir', dirPath);
        papers = files.map(file => {
            const savedTags = JSON.parse(localStorage.getItem(`paper_tags_${file.name}`) || '[]');
            return {
                ...file,
                tags: savedTags
            };
        });
        renderPapers();
    }

    // 渲染论文列表
    function renderPapers() {
        const filterText = paperFilterInput.value.toLowerCase();
        const filterTag = tagFilterSelect.value;
        
        let filteredPapers = papers.filter(paper => {
            const matchesText = paper.name.toLowerCase().includes(filterText);
            const matchesTag = !filterTag || paper.tags.includes(filterTag);
            return matchesText && matchesTag;
        });

        if (filteredPapers.length === 0) {
            paperListEl.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>未找到论文</h3>
                    <p>尝试更换筛选条件或选择其他文件夹</p>
                </div>`;
            return;
        }

        paperListEl.innerHTML = filteredPapers.map(paper => `
            <div class="paper-item" data-name="${paper.name}">
                <div class="paper-icon">
                    <i class="${getFileIcon(paper.ext)}"></i>
                </div>
                <div class="paper-info">
                    <div class="paper-title">${paper.name}</div>
                    <div class="paper-meta">${paper.ext.toUpperCase()} 文件</div>
                    <div class="paper-tags">
                        ${paper.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                        ${paper.tags.length === 0 ? '<span class="no-tag">未标记</span>' : ''}
                    </div>
                </div>
                <div class="paper-actions">
                    <button class="icon-btn open-btn" title="打开文件">
                        <i class="fas fa-external-link-alt"></i>
                    </button>
                    <button class="icon-btn tag-btn" title="管理标签">
                        <i class="fas fa-tag"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // 为每个论文项绑定事件
        document.querySelectorAll('.paper-item').forEach(item => {
            const paperName = item.getAttribute('data-name');
            const paper = papers.find(p => p.name === paperName);
            
            // 打开文件按钮
            item.querySelector('.open-btn').addEventListener('click', () => {
                // 在Electron中，可以使用shell打开文件
                const { shell } = require('electron');
                shell.openPath(paper.path).catch(err => {
                    console.error('打开文件失败:', err);
                    alert('无法打开此文件，可能是没有默认的应用程序与之关联。');
                });
            });
            
            // 标签管理按钮
            item.querySelector('.tag-btn').addEventListener('click', () => {
                openTagModal(paper);
            });
        });
    }

    // 获取文件类型图标
    function getFileIcon(ext) {
        const iconMap = {
            '.pdf': 'fas fa-file-pdf',
            '.doc': 'fas fa-file-word',
            '.docx': 'fas fa-file-word',
            '.txt': 'fas fa-file-alt',
            '.md': 'fas fa-file-code',
            '.htm': 'fas fa-file-code',
            '.html': 'fas fa-file-code',
        };
        return iconMap[ext] || 'fas fa-file';
    }

    // 论文筛选功能
    paperFilterInput.addEventListener('input', renderPapers);
    tagFilterSelect.addEventListener('change', renderPapers);

    // ========== 3. 待办事项模块 ==========
    const newTodoInput = document.getElementById('newTodoInput');
    const addTodoBtn = document.getElementById('addTodoBtn');
    const todoListEl = document.getElementById('todoList');
    const totalTasksEl = document.getElementById('totalTasks');
    const completedTasksEl = document.getElementById('completedTasks');
    let todos = JSON.parse(localStorage.getItem('life_assistant_todos') || '[]');

    // 初始化渲染待办事项
    renderTodos();

    // 添加待办事项
    function addTodo() {
        const text = newTodoInput.value.trim();
        if (!text) return;
        
        const newTodo = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        todos.push(newTodo);
        saveTodos();
        newTodoInput.value = '';
        renderTodos();
    }

    addTodoBtn.addEventListener('click', addTodo);
    newTodoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTodo();
    });

    // 渲染待办事项
    function renderTodos() {
        if (todos.length === 0) {
            todoListEl.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check-circle"></i>
                    <h3>暂无待办事项</h3>
                    <p>添加你的第一个任务，开始高效的一天！</p>
                </div>`;
        } else {
            todoListEl.innerHTML = todos.map(todo => `
                <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                    <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
                    <span class="todo-text">${escapeHtml(todo.text)}</span>
                    <button class="todo-delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </li>
            `).join('');
            
            // 绑定待办事项事件
            document.querySelectorAll('.todo-checkbox').forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const id = parseInt(this.closest('.todo-item').getAttribute('data-id'));
                    toggleTodo(id);
                });
            });
            
            document.querySelectorAll('.todo-delete').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.closest('.todo-item').getAttribute('data-id'));
                    deleteTodo(id);
                });
            });
        }
        
        updateStats();
    }

    // 切换待办状态
    function toggleTodo(id) {
        todos = todos.map(todo => {
            if (todo.id === id) {
                return { ...todo, completed: !todo.completed };
            }
            return todo;
        });
        saveTodos();
        renderTodos();
    }

    // 删除待办事项
    function deleteTodo(id) {
        if (!confirm('确定要删除这个任务吗？')) return;
        todos = todos.filter(todo => todo.id !== id);
        saveTodos();
        renderTodos();
    }

    // 更新统计信息
    function updateStats() {
        const total = todos.length;
        const completed = todos.filter(todo => todo.completed).length;
        totalTasksEl.textContent = `${total} 个任务`;
        completedTasksEl.textContent = `${completed} 已完成`;
    }

    // 保存待办事项到本地存储
    function saveTodos() {
        localStorage.setItem('life_assistant_todos', JSON.stringify(todos));
    }

    // ========== 4. DeepSeek对话模块 ==========
    const apiKeyInput = document.getElementById('apiKeyInput');
    const userInput = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatMessages = document.getElementById('chatMessages');
    let chatHistory = [];

    // 发送消息
    async function sendMessage() {
        const apiKey = apiKeyInput.value.trim();
        const message = userInput.value.trim();
        
        if (!apiKey) {
            alert('请先输入你的DeepSeek API Key');
            apiKeyInput.focus();
            return;
        }
        
        if (!message) return;
        
        // 添加用户消息到界面
        addMessageToUI('user', message);
        userInput.value = '';
        
        // 显示“思考中”状态
        const thinkingId = addThinkingMessage();
        
        try {
            // 调用DeepSeek API (这里使用官方示例格式)
            const response = await fetch('https://api.deepseek.com/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: [...chatHistory, { role: 'user', content: message }],
                    stream: false // 简化处理，不使用流式
                })
            });
            
            // 移除“思考中”消息
            removeMessage(thinkingId);
            
            if (!response.ok) {
                throw new Error(`API请求失败: ${response.status}`);
            }
            
            const data = await response.json();
            const aiResponse = data.choices[0].message.content;
            
            // 添加AI回复到界面和历史
            addMessageToUI('assistant', aiResponse);
            chatHistory.push({ role: 'user', content: message });
            chatHistory.push({ role: 'assistant', content: aiResponse });
            
        } catch (error) {
            console.error('对话出错:', error);
            removeMessage(thinkingId);
            addMessageToUI('assistant', `抱歉，出错了: ${error.message}。请检查API Key和网络连接。`);
        }
    }

    // 添加消息到UI
    function addMessageToUI(role, content) {
        const messageId = 'msg_' + Date.now();
        const messageEl = document.createElement('div');
        messageEl.className = `message ${role}`;
        messageEl.id = messageId;
        messageEl.innerHTML = `
            <div class="avatar">${role === 'user' ? '你' : 'AI'}</div>
            <div class="bubble">${content}</div>
        `;
        chatMessages.appendChild(messageEl);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return messageId;
    }

    // 添加“思考中”消息
    function addThinkingMessage() {
        const messageId = 'thinking_' + Date.now();
        const messageEl = document.createElement('div');
        messageEl.className = 'message assistant thinking';
        messageEl.id = messageId;
        messageEl.innerHTML = `
            <div class="avatar">AI</div>
            <div class="bubble">
                <i class="fas fa-spinner fa-spin"></i> 思考中...
            </div>
        `;
        chatMessages.appendChild(messageEl);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return messageId;
    }

    // 移除消息
    function removeMessage(id) {
        const msgEl = document.getElementById(id);
        if (msgEl) msgEl.remove();
    }

    // 发送消息事件绑定
    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // ========== 5. 论文标签模态框 ==========
    const tagModal = document.getElementById('tagModal');
    const modalPaperName = document.getElementById('modalPaperName');
    const saveTagsBtn = document.getElementById('saveTagsBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');

    // 打开标签编辑模态框
    function openTagModal(paper) {
        currentEditingPaper = paper;
        modalPaperName.textContent = paper.name;
        
        // 重置复选框
        document.querySelectorAll('.tag-options input').forEach(checkbox => {
            checkbox.checked = paper.tags.includes(checkbox.value);
        });
        
        tagModal.style.display = 'flex';
    }

    // 保存标签
    saveTagsBtn.addEventListener('click', () => {
        if (!currentEditingPaper) return;
        
        const selectedTags = [];
        document.querySelectorAll('.tag-options input:checked').forEach(checkbox => {
            selectedTags.push(checkbox.value);
        });
        
        // 更新论文标签
        currentEditingPaper.tags = selectedTags;
        localStorage.setItem(`paper_tags_${currentEditingPaper.name}`, JSON.stringify(selectedTags));
        
        // 更新显示并关闭模态框
        renderPapers();
        tagModal.style.display = 'none';
        currentEditingPaper = null;
    });

    // 关闭模态框
    closeModalBtn.addEventListener('click', () => {
        tagModal.style.display = 'none';
        currentEditingPaper = null;
    });

    // 点击模态框背景关闭
    tagModal.addEventListener('click', (e) => {
        if (e.target === tagModal) {
            tagModal.style.display = 'none';
            currentEditingPaper = null;
        }
    });

    // ========== 工具函数 ==========
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});