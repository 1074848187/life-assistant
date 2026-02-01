# 生活助手 (Life Assistant)

一个个人效率桌面应用，集成论文管理、待办事项和AI对话功能。

## 🚀 功能特点

### 📚 论文管理
- 浏览本地论文文件夹（支持PDF、Word、TXT、MD等格式）
- 为论文添加标签分类（精读、重要、待整理）
- 快速打开论文文件

### 📝 待办事项
- 添加、完成、删除任务
- 本地存储，数据不丢失
- 任务完成统计

### 🤖 AI对话
- 集成DeepSeek API
- 对话历史记录
- 智能问题回答

## 🛠️ 技术栈
- **前端**：HTML5 + CSS3 + JavaScript (ES6+)
- **桌面框架**：Electron
- **数据存储**：LocalStorage + 本地文件系统
- **UI图标**：Font Awesome

## 📦 安装与运行

### 方法一：开发模式运行
```bash
# 1. 安装依赖
npm install electron --save-dev

# 2. 运行应用
npm start