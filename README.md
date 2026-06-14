````markdown
# 🚀 AI 智能问答社区（AI QA Community）

一个基于 **React + FastAPI + PostgreSQL + DeepSeek API** 构建的智能问答社区系统，支持 AI 自动回答、流式输出、高赞排序等功能。

---

## ✨ 项目简介

本项目是一个类知乎/StackOverflow 的问答社区，结合大模型能力，实现：

- 用户提问 + AI 自动回答
- 用户互动（点赞 / 评论 / 收藏）
- 高赞回答排序
- 知识库上传（RAG 扩展）
- AI 流式输出（类似 ChatGPT）

---

## 🧠 核心亮点（面试重点）

- 🔥 **DeepSeek API 流式输出（SSE）**
- 🔥 **高赞回答排序（类似知乎）**
- 🔥 **完整社区闭环（问答 + 互动）**
- 🔥 **前后端分离架构**
- 🔥 **支持知识库扩展（RAG）**
- 🔥 **用户行为约束（点赞唯一性）**

---

## 🛠 技术栈

### 前端
- React
- Ant Design
- Axios
- React Router

### 后端
- FastAPI
- SQLAlchemy
- PostgreSQL
- JWT 认证（登录系统）

### AI 能力
- DeepSeek API
- 流式输出（StreamingResponse + SSE）

---

## 📦 项目结构

```bash
ai-qa-community/
├── backend/
│   ├── main.py
│   ├── models.py
│   ├── database.py
│   ├── crud.py
│   ├── uploads/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── QuestionDetail.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── AskQuestion.jsx
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── index.js
│   └── package.json
│
└── README.md
````

---

## 🚀 功能列表

### 👤 用户系统

* 用户注册
* 用户登录（JWT）
* 个人中心

---

### ❓ 问答系统

* 提问
* 查看问题详情
* 用户回答
* AI 自动回答（DeepSeek）

---

### 🤖 AI 能力

* 调用 DeepSeek API
* 流式输出（逐字显示）
* 自动生成回答并存入数据库

---

### 👍 社区互动

* 回答点赞（每用户仅一次）
* 问题点赞（独立表）
* 评论功能
* 收藏功能

---

### 📊 排序与推荐

* 回答按点赞数排序
* 高赞回答优先展示

---

### 🔍 搜索功能

* 关键词搜索问题
* 实时筛选

---

### 📚 知识库（扩展）

* 上传文件（.md / pdf / docx 等）
* 支持后续 RAG 扩展

---

## ⚙️ 本地运行

### 1️⃣ 克隆项目

```bash
git clone https://github.com/你的用户名/ai-qa-community.git
cd ai-qa-community
```

---

### 2️⃣ 后端启动

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

默认地址：

```text
http://localhost:8000
```

---

### 3️⃣ 前端启动

```bash
cd frontend
npm install
npm run dev
```

默认地址：

```text
http://localhost:3000
```

---

## 🧪 环境变量

在 `backend/.env` 中配置：

```env
DEEPSEEK_API_KEY=你的APIKey
DATABASE_URL=postgresql+psycopg2://postgres:密码@localhost:5432/ai_qa_db
```

---

## 🧱 数据库设计

核心表：

* users
* questions
* answers
* votes（回答点赞）
* question_likes（问题点赞）
* favorites
* comments
* knowledge_files

---

## 🔄 核心流程

### AI 回答流程：

```text
用户提问
   ↓
调用 DeepSeek API（stream）
   ↓
逐段返回前端（流式显示）
   ↓
完整回答存入数据库
```

---


## 📈 后续优化方向

* ⭐ 点赞取消功能
* ⭐ 最佳回答（采纳机制）
* ⭐ 热门问题推荐
* ⭐ 评论回复（楼中楼）
* ⭐ WebSocket 实时更新

---

## 👨‍💻 作者：罗伟明

* GitHub: [https://github.com/WL7749](https://github.com/WL7749)

