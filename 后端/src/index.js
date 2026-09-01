const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { swaggerUi, swaggerSpec } = require('./config/swagger');
const { AppError, errorHandler } = require('./middlewares/error.middleware');
const { notFoundHandler } = require('./middlewares/notFound.middleware');
const { validate, validateQuery } = require('./middlewares/validate.middleware');
const {
  registerSchema,
  loginSchema,
  createPOISchema,
  updatePOISchema,
  createCommentSchema,
  favoriteSchema,
  checkInSchema,
  nearbySchema,
  paginationSchema,
} = require('./validations/schemas');

const app = express();

// 自动捕获所有路由处理函数中的异步错误
['get', 'post', 'put', 'delete', 'patch'].forEach((method) => {
  const original = app[method].bind(app);
  app[method] = function (path, ...handlers) {
    const wrapped = handlers.map((handler) => {
      if (typeof handler === 'function' && handler.length <= 3) {
        return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
      }
      return handler;
    });
    return original(path, ...wrapped);
  };
});
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'my-secret-key';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
const success = (data, message = 'ok') => ({
  success: true, data, message, error: null
});

const fail = (message, code = 'ERROR') => ({
  success: false, data: null, message, error: { code }
});

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return next(new AppError('未登录', 401, 'UNAUTHORIZED'));
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    next(new AppError('登录已过期', 401, 'TOKEN_EXPIRED'));
  }
};
// multer 上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const suffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, suffix + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('只接受图片'));
  }
});

// 从 /uploads/xxx.png 中提取文件名并删除本地文件
function deleteUploadImages(imagePaths) {
  if (!imagePaths) return;
  const paths = Array.isArray(imagePaths) ? imagePaths : imagePaths.split(',');
  for (const img of paths) {
    if (!img) continue;
    const filename = img.replace(/^\/uploads\//, '');
    const filepath = path.join('uploads', filename);
    try {
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        console.log('🗑️ 删除图片:', filename);
      }
    } catch (err) {
      console.error('❌ 删除图片失败:', filename, err.message);
    }
  }
}

// 获取数据库中所有被引用的图片文件名
async function getReferencedImages() {
  const [pois, users] = await Promise.all([
    prisma.pOI.findMany({ select: { images: true } }),
    prisma.user.findMany({ select: { avatar: true } })
  ]);
  const referenced = new Set();
  pois.forEach(poi => {
    if (poi.images) poi.images.split(',').forEach(img => referenced.add(img.replace(/^\/uploads\//, '')));
  });
  users.forEach(user => {
    if (user.avatar) referenced.add(user.avatar.replace(/^\/uploads\//, ''));
  });
  return referenced;
}

/**
 * @swagger
 * /health:
 *   get:
 *     summary: 健康检查
 *     tags: [系统]
 *     responses:
 *       200:
 *         description: 服务运行中
 */
app.get('/health', (req, res) => {
  res.json(success({ status: 'running', version: '1.0.0' }));
});

// ===== 认证 =====

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: 用户注册
 *     tags: [认证]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, example: test@test.com }
 *               password: { type: string, example: '123456' }
 *               name: { type: string, example: 测试用户 }
 *     responses:
 *       201:
 *         description: 注册成功
 */
app.post('/api/auth/register', validate(registerSchema), async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json(fail('邮箱已注册', 'EMAIL_EXISTS'));
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashed, name: name || null },
      select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true }
    });
    const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json(success({ user, token }, '注册成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: 用户登录
 *     tags: [认证]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, example: admin@example.com }
 *               password: { type: string, example: '123456' }
 *     responses:
 *       200:
 *         description: 登录成功，返回 token
 */
app.post('/api/auth/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json(fail('邮箱或密码错误', 'INVALID_CREDENTIALS'));
    }
    const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...u } = user;
    res.json(success({ user: u, token }, '登录成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: 获取当前登录用户
 *     tags: [认证]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: 返回当前用户信息
 */
app.get('/api/auth/me', auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, email: true, name: true, avatar: true, role: true, createdAt: true }
    });
    res.json(success({ user }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ===== 分类 =====

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: 获取分类列表
 *     tags: [分类]
 *     responses:
 *       200:
 *         description: 分类列表
 */
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sort: 'asc' },
      select: { id: true, name: true, icon: true, color: true, _count: { select: { pois: true } } }
    });
    res.json(success({ categories }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.get('/api/categories/:id', async (req, res) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { pois: { where: { isActive: true }, take: 10 } }
    });
    if (!category) return res.status(404).json(fail('分类不存在', 'NOT_FOUND'));
    res.json(success({ category }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ===== POI 点位 =====
/**
 * @swagger
 * /pois:
 *   get:
 *     summary: 获取 POI 列表
 *     tags: [POI]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: categoryId
 *         schema: { type: string }
 *       - in: query
 *         name: keyword
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: POI 列表
 */
app.get('/api/pois', validateQuery(paginationSchema), async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const { categoryId, keyword, lat, lng, radius } = req.query;

    const where = { isActive: true };
    if (categoryId) where.categoryId = categoryId;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { description: { contains: keyword } },
        { tags: { contains: keyword } },
        { address: { contains: keyword } }
      ];
    }
    if (lat && lng && radius) {
      const r = parseFloat(radius);
      where.latitude = { gte: parseFloat(lat) - r, lte: parseFloat(lat) + r };
      where.longitude = { gte: parseFloat(lng) - r, lte: parseFloat(lng) + r };
    }

    const [pois, total] = await Promise.all([
      prisma.pOI.findMany({
        where, skip, take: limit, orderBy: { avgRating: 'desc' },
        include: { category: { select: { id: true, name: true, icon: true, color: true } }, _count: { select: { comments: true, favorites: true } } }
      }),
      prisma.pOI.count({ where })
    ]);
    res.json(success({ pois, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

/**
 * @swagger
 * /pois/{id}:
 *   get:
 *     summary: 获取 POI 详情
 *     tags: [POI]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: POI 详情
 */
app.get('/api/pois/:id', async (req, res) => {
  try {
    const poi = await prisma.pOI.findUnique({
      where: { id: req.params.id },
      include: {
        category: { select: { id: true, name: true, icon: true, color: true } },
        comments: { orderBy: { createdAt: 'desc' }, take: 5, include: { user: { select: { id: true, name: true, avatar: true } } } },
        _count: { select: { comments: true, favorites: true, checkIns: true } }
      }
    });
    if (!poi || !poi.isActive) return res.status(404).json(fail('点位不存在', 'NOT_FOUND'));
    res.json(success({ poi }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

/**
 * @swagger
 * /pois:
 *   post:
 *     summary: 创建 POI（管理员）
 *     tags: [POI]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/POI'
 *     responses:
 *       201:
 *         description: 创建成功
 */
app.post('/api/pois', auth, validate(createPOISchema), async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json(fail('仅管理员可创建点位', 'FORBIDDEN'));
    const poi = await prisma.pOI.create({ data: req.body, include: { category: { select: { id: true, name: true } } } });
    res.status(201).json(success({ poi }, '创建成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.put('/api/pois/:id', auth, validate(updatePOISchema), async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json(fail('仅管理员可修改点位', 'FORBIDDEN'));
    const poi = await prisma.pOI.update({ where: { id: req.params.id }, data: req.body, include: { category: { select: { id: true, name: true } } } });
    res.json(success({ poi }, '更新成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

/**
 * @swagger
 * /pois/{id}:
 *   delete:
 *     summary: 删除 POI（管理员）
 *     tags: [POI]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: 删除成功
 */
app.delete('/api/pois/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json(fail('仅管理员可删除点位', 'FORBIDDEN'));
    const poi = await prisma.pOI.findUnique({ where: { id: req.params.id } });
    if (!poi) return res.status(404).json(fail('点位不存在', 'NOT_FOUND'));
    deleteUploadImages(poi.images);
    await prisma.pOI.delete({ where: { id: req.params.id } });
    res.json(success(null, '删除成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ===== 评论 =====
app.get('/api/comments', async (req, res) => {
  try {
    const { poiId, page, limit } = req.query;
    if (!poiId) return res.status(400).json(fail('缺少 poiId 参数'));
    const p = Math.max(1, parseInt(page) || 1);
    const l = Math.min(50, Math.max(1, parseInt(limit) || 10));
    const skip = (p - 1) * l;

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({ where: { poiId }, skip, take: l, orderBy: { createdAt: 'desc' }, include: { user: { select: { id: true, name: true, avatar: true } } } }),
      prisma.comment.count({ where: { poiId } })
    ]);
    res.json(success({ comments, pagination: { page: p, limit: l, total } }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.post('/api/comments', auth, validate(createCommentSchema), async (req, res) => {
  try {
    const { poiId, content, rating } = req.body;
    if (!content || !content.trim()) return res.status(400).json(fail('评论内容不能为空'));
    const poi = await prisma.pOI.findUnique({ where: { id: poiId } });
    if (!poi) return res.status(404).json(fail('点位不存在'));

    const comment = await prisma.comment.create({
      data: { content: content.trim(), rating: rating ? parseInt(rating) : null, poiId, userId: req.user.userId },
      include: { user: { select: { id: true, name: true, avatar: true } } }
    });

    const allRatings = await prisma.comment.findMany({ where: { poiId, rating: { not: null } }, select: { rating: true } });
    if (allRatings.length > 0) {
      const avg = allRatings.reduce((s, c) => s + c.rating, 0) / allRatings.length;
      await prisma.pOI.update({ where: { id: poiId }, data: { avgRating: Math.round(avg * 10) / 10, reviewCount: allRatings.length } });
    }
    res.status(201).json(success({ comment }, '评论成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.delete('/api/comments/:id', auth, async (req, res) => {
  try {
    const comment = await prisma.comment.findUnique({ where: { id: req.params.id } });
    if (!comment) return res.status(404).json(fail('评论不存在'));
    if (comment.userId !== req.user.userId && req.user.role !== 'ADMIN') return res.status(403).json(fail('无权删除', 'FORBIDDEN'));
    await prisma.comment.delete({ where: { id: req.params.id } });

    const poiId = comment.poiId;
    const allRatings = await prisma.comment.findMany({ where: { poiId, rating: { not: null } }, select: { rating: true } });
    const avg = allRatings.length > 0 ? allRatings.reduce((s, c) => s + c.rating, 0) / allRatings.length : 0;
    await prisma.pOI.update({ where: { id: poiId }, data: { avgRating: Math.round(avg * 10) / 10, reviewCount: allRatings.length } });
    res.json(success(null, '删除成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});
// ========== 评论点赞（点赞/取消赞自动切换）==========
const userLikes = new Map(); // 记录用户点赞状态

 
app.post('/api/comments/:id/like', auth, async (req, res) => {
  try {
    const key = req.user.userId + ':' + req.params.id;
    const hasLiked = userLikes.has(key);
    
    if (hasLiked) {
      // 已点赞，取消赞
      userLikes.delete(key);
      const comment = await prisma.comment.update({
        where: { id: req.params.id },
        data: { likes: { decrement: 1 } }
      });
      res.json(success({ likes: comment.likes, isLiked: false }, '取消点赞'));
    } else {
      // 未点赞，添加赞
      userLikes.set(key, true);
      const comment = await prisma.comment.update({
        where: { id: req.params.id },
        data: { likes: { increment: 1 } }
      });
      res.json(success({ likes: comment.likes, isLiked: true }, '点赞成功'));
    }
  } catch (err) { res.status(400).json(fail(err.message)); }
});

// ===== 收藏 =====
app.post('/api/favorites', auth, validate(favoriteSchema), async (req, res) => {
  try {
    const { poiId } = req.body;
    const userId = req.user.userId;
    const existing = await prisma.favorite.findUnique({ where: { userId_poiId: { userId, poiId } } });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      res.json(success({ isFavorite: false }, '已取消收藏'));
    } else {
      await prisma.favorite.create({ data: { userId, poiId } });
      res.json(success({ isFavorite: true }, '收藏成功'));
    }
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.get('/api/favorites', auth, async (req, res) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user.userId },
      include: { poi: { include: { category: { select: { id: true, name: true, icon: true } } } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(success({ favorites }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ===== 打卡 =====
app.post('/api/checkins', auth, validate(checkInSchema), async (req, res) => {
  try {
    const { poiId, note, images } = req.body;
    const poi = await prisma.pOI.findUnique({ where: { id: poiId } });
    if (!poi) return res.status(404).json(fail('点位不存在'));
    const checkIn = await prisma.checkIn.create({
      data: { poiId, userId: req.user.userId, note: note || null, images: images || null },
      include: { poi: { select: { id: true, name: true } }, user: { select: { id: true, name: true, avatar: true } } }
    });
    res.status(201).json(success({ checkIn }, '打卡成功'));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.get('/api/checkins/me', auth, async (req, res) => {
  try {
    const checkIns = await prisma.checkIn.findMany({
      where: { userId: req.user.userId },
      include: { poi: { select: { id: true, name: true, images: true, category: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(success({ checkIns }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.get('/api/checkins', async (req, res) => {
  try {
    const { poiId } = req.query;
    if (!poiId) return res.status(400).json(fail('缺少 poiId 参数'));
    const checkIns = await prisma.checkIn.findMany({
      where: { poiId }, include: { user: { select: { id: true, name: true, avatar: true } } },
      orderBy: { createdAt: 'desc' }, take: 20
    });
    res.json(success({ checkIns }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ===== 路线 =====

/**
 * @swagger
 * /routes:
 *   get:
 *     summary: 获取路线列表
 *     tags: [路线]
 *     responses:
 *       200:
 *         description: 路线列表
 */
app.get('/api/routes', async (req, res) => {
  try {
    const routes = await prisma.route.findMany({
      where: { isActive: true },
      orderBy: { likes: 'desc' },
      include: { stops: { orderBy: { order: 'asc' }, include: { poi: { select: { id: true, name: true, images: true, latitude: true, longitude: true } } } }, _count: { select: { stops: true } } }
    });
    res.json(success({ routes }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.get('/api/routes/:id', async (req, res) => {
  try {
    const route = await prisma.route.findUnique({
      where: { id: req.params.id },
      include: { stops: { orderBy: { order: 'asc' }, include: { poi: { include: { category: { select: { id: true, name: true, icon: true } } } } } } }
    });
    if (!route || !route.isActive) return res.status(404).json(fail('路线不存在'));
    res.json(success({ route }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ===== 排行榜 =====
app.get('/api/rankings/rating', async (req, res) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const pois = await prisma.pOI.findMany({
      where: { isActive: true, avgRating: { gt: 0 } },
      orderBy: [{ avgRating: 'desc' }, { reviewCount: 'desc' }],
      take: limit,
      include: { category: { select: { id: true, name: true, icon: true } }, _count: { select: { comments: true } } }
    });
    res.json(success({ pois }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

app.get('/api/rankings/checkin', async (req, res) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const pois = await prisma.pOI.findMany({
      where: { isActive: true },
      orderBy: { checkIns: { _count: 'desc' } },
      take: limit,
      include: { category: { select: { id: true, name: true, icon: true } }, _count: { select: { checkIns: true } } }
    });
    res.json(success({ pois }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});

// ========== 步行时间计算 ==========
function calcWalkTime(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + 
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const walkTime = Math.round((distance * 1.4) / 72);
  return { distance: Math.round(distance), walkTime };
}

/**
 * @swagger
 * /nearby:
 *   get:
 *     summary: 附近 POI 推荐（按步行时间排序）
 *     tags: [POI]
 *     parameters:
 *       - in: query
 *         name: lat
 *         required: true
 *         schema: { type: number, example: 39.93 }
 *       - in: query
 *         name: lng
 *         required: true
 *         schema: { type: number, example: 119.53 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: 附近 POI 列表
 */
app.get('/api/nearby', validateQuery(nearbySchema), async (req, res) => {
  try {
    const { lat, lng, limit = 20 } = req.query;
    if (!lat || !lng) return res.status(400).json(fail('缺少经纬度参数'));

    const pois = await prisma.pOI.findMany({
      where: { isActive: true },
      include: {
        category: { select: { id: true, name: true, icon: true, color: true } }
      }
    });

    const withTime = pois.map(poi => {
      const { distance, walkTime } = calcWalkTime(
        parseFloat(lat), parseFloat(lng),
        poi.latitude, poi.longitude
      );
      return {
        ...poi,
        distance,
        walkTime,
        walkTimeStr: walkTime < 60 ? walkTime + '分钟' : Math.floor(walkTime / 60) + '小时' + (walkTime % 60) + '分钟'
      };
    }).sort((a, b) => a.walkTime - b.walkTime).slice(0, parseInt(limit));

    res.json(success({ pois: withTime }));
  } catch (err) { res.status(400).json(fail(err.message)); }
});

// ===== 首页推荐 =====
/**
 * @swagger
 * /home:
 *   get:
 *     summary: 首页推荐数据
 *     tags: [首页]
 *     responses:
 *       200:
 *         description: 返回分类、热门 POI、最新 POI、路线
 */
app.get('/api/home', async (req, res) => {
  try {
    const [categories, hotPois, newPois, routes] = await Promise.all([
      prisma.category.findMany({ orderBy: { sort: 'asc' }, select: { id: true, name: true, icon: true, color: true, _count: { select: { pois: true } } } }),
      prisma.pOI.findMany({ where: { isActive: true }, orderBy: { avgRating: 'desc' }, take: 8, include: { category: { select: { name: true, icon: true } }, _count: { select: { comments: true } } } }),
      prisma.pOI.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' }, take: 8, include: { category: { select: { name: true, icon: true } }, _count: { select: { comments: true } } } }),
      prisma.route.findMany({ where: { isActive: true }, orderBy: { likes: 'desc' }, take: 4, include: { _count: { select: { stops: true } } } })
    ]);
    res.json(success({ categories, hotPois, newPois, routes }));
  } catch (err) {
    res.status(400).json(fail(err.message));
  }
});
// ========== 文件上传 ==========
app.post('/api/upload/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json(fail('请上传图片'));
    const imageUrl = '/uploads/' + req.file.filename;
    await prisma.user.update({ where: { id: req.user.userId }, data: { avatar: imageUrl } });
    res.json(success({ url: imageUrl }, '头像上传成功'));
  } catch (err) { res.status(400).json(fail(err.message)); }
});

app.post('/api/upload/poi/:id', auth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json(fail('请上传图片'));
    if (req.user.role !== 'ADMIN') return res.status(403).json(fail('仅管理员'));
    const imageUrl = '/uploads/' + req.file.filename;
    const poi = await prisma.pOI.findUnique({ where: { id: req.params.id } });
    const images = poi.images ? poi.images + ',' + imageUrl : imageUrl;
    await prisma.pOI.update({ where: { id: req.params.id }, data: { images } });
    res.json(success({ url: imageUrl }, '上传成功'));
  } catch (err) { res.status(400).json(fail(err.message)); }
});

/**
 * @swagger
 * /admin/cleanup-images:
 *   post:
 *     summary: 清理未引用图片（管理员）
 *     tags: [管理]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: 清理完成
 */
app.post('/api/admin/cleanup-images', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json(fail('仅管理员可清理图片', 'FORBIDDEN'));
    const referenced = await getReferencedImages();
    const files = fs.readdirSync('uploads').filter(f => fs.statSync(path.join('uploads', f)).isFile());
    const deleted = [];
    for (const file of files) {
      if (!referenced.has(file)) {
        fs.unlinkSync(path.join('uploads', file));
        deleted.push(file);
      }
    }
    res.json(success({ deletedCount: deleted.length, deleted }, '清理完成'));
  } catch (err) { res.status(400).json(fail(err.message)); }
});

// ===== Swagger 文档 =====
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ===== 404 处理 =====
app.use(notFoundHandler);

// ===== 全局错误处理 =====
app.use(errorHandler);

// ===== 启动 =====
app.listen(PORT, () => {
  console.log(`🚀 校园推荐后端运行中...`);
  console.log(`   本地地址: http://localhost:${PORT}`);
  console.log(`   Swagger文档: http://localhost:${PORT}/api-docs`);
  console.log(`   首页接口: http://localhost:${PORT}/api/home`);
  console.log(`   健康检查: http://localhost:${PORT}/health`);
});