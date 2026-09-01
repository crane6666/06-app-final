# 燕山大学生活指南 · 全栈项目

以燕大 **7 个校门** 为线索的校园周边生活指南：222 家实测店铺（食堂档口、商圈美食、小吃街、美食锦囊榜单）、63 条优惠日历、Leaflet 地图打点，支持 **用户注册登录、店铺评论评分、收藏**。

```
ysuseacher/
├── 前端/    React 19 + Vite 7 + TypeScript + TanStack Query + Leaflet
└── 后端/    Express + TypeScript + Prisma + SQLite
```

## 快速开始

### 1. 启动后端（端口 3000）

```bash
cd 后端
npm install
npx prisma db push        # 建表（首次）
npm run db:seed           # 导入全部业务数据（首次）
npm run dev               # http://localhost:3000
```

- API 文档（Swagger）：http://localhost:3000/api-docs
- 健康检查：http://localhost:3000/health
- 数据库配置在 `后端/.env`（默认 SQLite 零配置，可换 PostgreSQL/Supabase）

### 2. 启动前端（端口 5173）

```bash
cd 前端
npm install
npm run dev               # http://localhost:5173
```

- 亮色入口：`/`（index.html） · 夜间入口：`/glass.html`
- API 地址在 `前端/.env` 的 `VITE_API_BASE_URL`（默认 http://localhost:3000）
- **后端不可达时前端自动回退到内置静态数据**（只读模式，评论/收藏不可用），静态部署依然能看

## 架构一览

### 数据流

```
前端 data.ts（数据源 + 离线回退）
   │  npm run seed:generate（后端目录下）
   ▼
后端 prisma/seed-data.json ──npm run db:seed──▶ SQLite
   ▼
REST API（/api/gates、/api/pois、/api/comments …）
   ▼
前端 src/api/（fetch 封装 + 类型 + 适配器）──▶ TanStack Query ──▶ 界面
```

改数据：改 `前端/src/data.ts` → `cd 后端 && npm run seed:generate && npm run db:seed`。

### 前端结构（前端/src）

| 位置 | 作用 |
|---|---|
| `api/` | client（fetch+JWT）、types、adapters（API 模型→前端模型）、端点函数 |
| `contexts/DataContext.tsx` | useQuery 加载校门/优惠数据，失败回退静态数据 |
| `contexts/AuthContext.tsx` | 登录态（JWT 存 localStorage）、注册/登录/登出 |
| `App.tsx` | 全部视图：首页（扉页）/ 校门列表 / 校门详情 / 探索页 / 店铺弹窗（评论+收藏） |
| `components/Sidebar.tsx` | 全局导航：桌面左侧边栏，移动端自动变底部标签栏 |
| `components/ExploreView.tsx` | 探索页：自绘 SVG 校园示意图（真实坐标投影）+ 场景筛选 |
| `components/PromotionsView.tsx` | 薅羊毛日历独立页：按星期筛选的品牌优惠 |
| `components/SettingsPanel.tsx` | 设置面板 + 账号登录/注册 |
| `data.ts` | 原始业务数据（种子来源 + 离线回退） |

### 后端结构（后端/src）

```
index.ts                 启动入口（cors/json/uploads/路由挂载）
routes/
  auth.routes.ts         注册 / 登录 / 当前用户（JWT + bcrypt）
  gate.routes.ts         校门层级：校门→建筑→楼层→店铺、直属散点
  poi.routes.ts          POI 分页/搜索/详情、分类、管理员 CRUD
  interaction.routes.ts  评论（自动重算均分）、点赞、收藏、打卡
  route.routes.ts        推荐路线
  upload.routes.ts       头像/店铺图片上传、未引用图片清理
  misc.routes.ts         附近推荐（步行时间排序）、排行榜、首页聚合、优惠日历
middlewares/             auth（JWT）、validate（Zod）、error（统一响应格式）
validations/schemas.ts   Zod 请求校验
prisma/schema.prisma     User/Category/Gate/Building/Floor/POI/Promotion/Comment/Favorite/CheckIn/Route
```

统一响应格式：`{ success, data, message, error }`。

## 设计系统（极简工具风）

- 亮色：`#fafafa` 底 + 白色面板 + 1px `#e7e7e7` 细边框；夜间：`#0a0a0a` 底 + `#141414` 面板
- 单一强调色（靛蓝 `#4f46e5`），无渐变、无毛玻璃、无 emoji 图标（lucide-react + 分类色点）
- 全部颜色经 `App.css` 顶部 CSS 变量（token）驱动，两套主题同一套组件类

## 部署

- **前端**：`npm run build` 后 `dist/` 为纯静态产物，可拖 Netlify / 传 Vercel；生产环境把 `VITE_API_BASE_URL` 指向线上后端地址
- **后端**：`npm run build && npm start`（Node 20+）；数据库默认 SQLite（文件随仓库运行目录），上生产建议换 PostgreSQL 并把 `JWT_SECRET` 换成强随机值
- 后端可部署到 Railway / Render / 自有服务器，记得配置 CORS（`FRONTEND_URL`）

## 后续可选项（未做）

- react-router URL 路由（当前为 state 切页，分享/回退不经过 URL）
- 管理员后台（POI CRUD 接口已就绪，缺管理界面）
- Supabase/PostgreSQL 生产数据库迁移
