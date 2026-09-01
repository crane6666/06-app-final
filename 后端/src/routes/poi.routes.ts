import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { auth, adminOnly } from '../middlewares/auth.middleware';
import { validate, validateQuery, asyncHandler } from '../middlewares/validate.middleware';
import { AppError } from '../middlewares/error.middleware';
import { createPOISchema, updatePOISchema, paginationSchema } from '../validations/schemas';
import { success } from '../utils/response';
import { deleteUploadImages } from '../utils/images';

const prisma = new PrismaClient();
const router = Router();

// ===== 分类 =====

/** 分类列表 */
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { sort: 'asc' },
      select: { id: true, name: true, icon: true, color: true, _count: { select: { pois: true } } },
    });
    res.json(success({ categories }));
  })
);

/** 分类详情（含前 10 个 POI） */
router.get(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { pois: { where: { isActive: true }, take: 10 } },
    });
    if (!category) throw new AppError('分类不存在', 404, 'NOT_FOUND');
    res.json(success({ category }));
  })
);

// ===== POI =====

/**
 * @swagger
 * /pois:
 *   get:
 *     summary: POI 列表（分页/分类/关键词/范围过滤）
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
router.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(String(req.query.page)) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit)) || 20));
    const skip = (page - 1) * limit;
    const { categoryId, keyword, lat, lng, radius } = req.query as Record<string, string | undefined>;

    const where: Record<string, unknown> = { isActive: true };
    if (categoryId) where.categoryId = categoryId;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { description: { contains: keyword } },
        { tags: { contains: keyword } },
        { address: { contains: keyword } },
      ];
    }
    if (lat && lng && radius) {
      const r = parseFloat(radius);
      where.latitude = { gte: parseFloat(lat) - r, lte: parseFloat(lat) + r };
      where.longitude = { gte: parseFloat(lng) - r, lte: parseFloat(lng) + r };
    }

    const [pois, total] = await Promise.all([
      prisma.pOI.findMany({
        where,
        skip,
        take: limit,
        orderBy: { avgRating: 'desc' },
        include: {
          category: { select: { id: true, name: true, icon: true, color: true } },
          _count: { select: { comments: true, favorites: true } },
        },
      }),
      prisma.pOI.count({ where }),
    ]);
    res.json(success({ pois, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }));
  })
);

/** POI 详情（含最近 5 条评论） */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const poi = await prisma.pOI.findUnique({
      where: { id: req.params.id },
      include: {
        category: { select: { id: true, name: true, icon: true, color: true } },
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { user: { select: { id: true, name: true, avatar: true } } },
        },
        _count: { select: { comments: true, favorites: true, checkIns: true } },
      },
    });
    if (!poi || !poi.isActive) throw new AppError('点位不存在', 404, 'NOT_FOUND');
    res.json(success({ poi }));
  })
);

/** 创建 POI（管理员） */
router.post(
  '/',
  auth,
  adminOnly,
  validate(createPOISchema),
  asyncHandler(async (req, res) => {
    const poi = await prisma.pOI.create({
      data: req.body,
      include: { category: { select: { id: true, name: true } } },
    });
    res.status(201).json(success({ poi }, '创建成功'));
  })
);

/** 更新 POI（管理员） */
router.put(
  '/:id',
  auth,
  adminOnly,
  validate(updatePOISchema),
  asyncHandler(async (req, res) => {
    const poi = await prisma.pOI.update({
      where: { id: req.params.id },
      data: req.body,
      include: { category: { select: { id: true, name: true } } },
    });
    res.json(success({ poi }, '更新成功'));
  })
);

/** 删除 POI（管理员，同时清理本地图片文件） */
router.delete(
  '/:id',
  auth,
  adminOnly,
  asyncHandler(async (req, res) => {
    const poi = await prisma.pOI.findUnique({ where: { id: req.params.id } });
    if (!poi) throw new AppError('点位不存在', 404, 'NOT_FOUND');
    deleteUploadImages(poi.images);
    await prisma.pOI.delete({ where: { id: req.params.id } });
    res.json(success(null, '删除成功'));
  })
);

// ===== 附近推荐 / 排行榜（见 misc.routes.ts，保持顶层路径 /api/nearby、/api/rankings/*） =====

export default router;
