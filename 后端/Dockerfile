# ============================================
# 生产环境 Dockerfile
# 使用多阶段构建减小镜像体积
# ============================================

# 构建阶段
FROM node:20-alpine AS builder

WORKDIR /app

# 先复制依赖文件（利用 Docker 缓存）
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci

# 复制源代码并构建
COPY . .
RUN npx prisma generate
RUN npm run build

# 生产阶段
FROM node:20-alpine

WORKDIR /app

# 安装生产依赖
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --only=production && npm cache clean --force

# 复制构建产物
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# 非 root 用户运行（安全）
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001
USER nodejs

EXPOSE 3000

# 启动命令（包含数据库迁移）
CMD npx prisma migrate deploy && node dist/index.js