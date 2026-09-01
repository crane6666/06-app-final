# 🚀 一个月速成后端 - Express + TypeScript + Prisma 脚手架

> **目标**：前端已就绪，一个月搭出完整后端 API

## 技术栈

| 层级 | 技术 | 用途 |
|------|------|------|
| 运行时 | Node.js + Express | Web 服务器 |
| 语言 | TypeScript | 类型安全 |
| ORM | Prisma | 数据库操作 |
| 数据库 | PostgreSQL (Supabase) | 数据存储 |
| 认证 | JWT + bcrypt | 用户登录/注册 |
| 验证 | Zod | 请求参数校验 |
| 文档 | Swagger UI | API 文档 |
| 日志 | Winston | 应用日志 |
| 测试 | Jest + Supertest | 接口测试 |

## 快速开始

### 1. 克隆项目并安装依赖

```bash
cd backend-starter
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 Supabase 数据库连接信息。

### 3. 初始化数据库

```bash
npx prisma migrate dev --name init
npx prisma generate
npm run db:seed
```

### 4. 启动开发服务器

```bash
npm run dev
```

服务启动后访问：
- API: `http://localhost:3000`
- 文档: `http://localhost:3000/api-docs`
- 健康检查: `http://localhost:3000/health`

## 项目结构

```
backend/
├── prisma/
│   ├── schema.prisma      # 数据库模型定义
│   └── seed.ts            # 种子数据
├── src/
│   ├── config/
│   │   └── swagger.ts     # Swagger 文档配置
│   ├── controllers/       # 控制器层
│   ├── middlewares/
│   │   ├── auth.middleware.ts      # JWT 认证
│   │   ├── error.middleware.ts     # 错误处理
│   │   ├── notFound.middleware.ts  # 404处理
│   │   └── validate.middleware.ts  # 请求验证
│   ├── routes/
│   │   ├── auth.routes.ts # 认证路由
│   │   ├── user.routes.ts # 用户路由
│   │   └── post.routes.ts # 文章路由（示例）
│   ├── services/          # 业务服务层
│   ├── utils/
│   │   └── logger.ts      # Winston 日志
│   ├── types/
│   │   └── index.ts       # 类型定义
│   └── index.ts           # 服务入口
├── tests/
│   ├── setup.ts           # 测试配置
│   └── auth.test.ts       # 认证测试
├── .env.example           # 环境变量模板
├── .gitignore
├── jest.config.js         # Jest 配置
├── nodemon.json           # Nodemon 配置
├── package.json
└── tsconfig.json          # TypeScript 配置
```

## 已有 API 接口

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |
| GET | `/api/auth/me` | 获取当前用户（需登录） |

### 用户
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/users` | 用户列表（管理员） |
| GET | `/api/users/:id` | 用户详情 |
| PUT | `/api/users/profile` | 更新资料（需登录） |

### 文章（示例 CRUD）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/posts` | 文章列表 |
| GET | `/api/posts/:id` | 文章详情 |
| POST | `/api/posts` | 创建文章（需登录） |
| PUT | `/api/posts/:id` | 更新文章（需登录） |
| DELETE | `/api/posts/:id` | 删除文章（需登录） |

## 常用命令

```bash
# 开发模式（热重载）
npm run dev

# 运行测试
npm run test

# 数据库迁移
npx prisma migrate dev --name xxx

# 数据库推送（快速同步 schema）
npm run db:push

# 数据库可视化
npm run db:studio

# 填充种子数据
npm run db:seed

# 构建生产版本
npm run build

# 生产环境运行
npm start
```

## Supabase 配置指南

1. 注册 [Supabase](https://supabase.com) 账号
2. 创建新项目
3. 进入 **Project Settings → Database**
4. 复制 **Connection string** (URI 格式)
5. 填入 `.env` 的 `DATABASE_URL`
6. 进入 **Project Settings → API**
7. 复制 URL 和 anon key 填入 `SUPABASE_URL` 和 `SUPABASE_ANON_KEY`

## 一个月学习路线

详见 [一个月学习计划.md](一个月学习计划.md)

## 关键提示

- ✅ 先让接口跑起来，再优化细节
- ✅ 每写一个接口就让前端联调
- ✅ 遇到报错先看日志 (`logger.error`)
- ✅ 用 Swagger UI 测试接口（`http://localhost:3000/api-docs`）
- ✅ 用 Prisma Studio 查看数据库（`npm run db:studio`）
- ❌ 不要纠结完美架构，先实现功能
- ❌ 不要过早优化性能
- ❌ 不要重复造轮子（用 Supabase Auth 不用自建）