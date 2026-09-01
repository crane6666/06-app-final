import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { auth } from '../middlewares/auth.middleware';
import { validate, asyncHandler } from '../middlewares/validate.middleware';
import { AppError } from '../middlewares/error.middleware';
import { createCommentSchema, favoriteSchema, checkInSchema } from '../validations/schemas';
import { success } from '../utils/response';

const prisma = new PrismaClient();
const router = Router();

// 点赞状态记录（进程内存，重启后重置；与原实现一致）
const userLikes = new Map<string, boolean>();

// ===== 评论 =====

/** 某个 POI 的评论列表（分页） */
router.get(
  '/comments',
  asyncHandler(async (req, res) => {
    const { poiId, page, limit } = req.query as Record<string, string | undefined>;
    if (!poiId) throw new AppError('缺少 poiId 参数', 400, 'BAD_REQUEST');
    const p = Math.max(1, parseInt(page || '') || 1);
    const l = Math.min(50, Math.max(1, parseInt(limit || '') || 10));

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where: { poiId },
        skip: (p - 1) * l,
        take: l,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, avatar: true } } },
      }),
      prisma.comment.count({ where: { poiId } }),
    ]);
    res.json(success({ comments, pagination: { page: p, limit: l, total } }));
  })
);

/** 发表评论（可带 1-5 分评分，自动重算 POI 均分） */
router.post(
  '/comments',
  auth,
  validate(createCommentSchema),
  asyncHandler(async (req, res) => {
    const { poiId, content, rating } = req.body;
    const poi = await prisma.pOI.findUnique({ where: { id: poiId } });
    if (!poi) throw new AppError('点位不存在', 404, 'NOT_FOUND');

    const comment = await prisma.comment.create({
      data: { content: content.trim(), rating: rating ?? null, poiId, userId: req.user!.userId },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });
    await recalcPoiRating(poiId);
    res.status(201).json(success({ comment }, '评论成功'));
  })
);

/** 删除评论（本人或管理员，删除后重算均分） */
router.delete(
  '/comments/:id',
  auth,
  asyncHandler(async (req, res) => {
    const comment = await prisma.comment.findUnique({ where: { id: req.params.id } });
    if (!comment) throw new AppError('评论不存在', 404, 'NOT_FOUND');
    if (comment.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError('无权删除', 403, 'FORBIDDEN');
    }
    await prisma.comment.delete({ where: { id: req.params.id } });
    await recalcPoiRating(comment.poiId);
    res.json(success(null, '删除成功'));
  })
);

/** 评论点赞 / 取消点赞（自动切换） */
router.post(
  '/comments/:id/like',
  auth,
  asyncHandler(async (req, res) => {
    const key = `${req.user!.userId}:${req.params.id}`;
    const hasLiked = userLikes.has(key);
    if (hasLiked) {
      userLikes.delete(key);
      const comment = await prisma.comment.update({
        where: { id: req.params.id },
        data: { likes: { decrement: 1 } },
      });
      res.json(success({ likes: comment.likes, isLiked: false }, '取消点赞'));
    } else {
      userLikes.set(key, true);
      const comment = await prisma.comment.update({
        where: { id: req.params.id },
        data: { likes: { increment: 1 } },
      });
      res.json(success({ likes: comment.likes, isLiked: true }, '点赞成功'));
    }
  })
);

// ===== 收藏 =====

/** 收藏 / 取消收藏（切换） */
router.post(
  '/favorites',
  auth,
  validate(favoriteSchema),
  asyncHandler(async (req, res) => {
    const { poiId } = req.body;
    const userId = req.user!.userId;
    const existing = await prisma.favorite.findUnique({ where: { userId_poiId: { userId, poiId } } });
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      res.json(success({ isFavorite: false }, '已取消收藏'));
    } else {
      await prisma.favorite.create({ data: { userId, poiId } });
      res.json(success({ isFavorite: true }, '收藏成功'));
    }
  })
);

/** 我的收藏列表 */
router.get(
  '/favorites',
  auth,
  asyncHandler(async (req, res) => {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.userId },
      include: { poi: { include: { category: { select: { id: true, name: true, icon: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(success({ favorites }));
  })
);

// ===== 打卡 =====

/** 打卡 */
router.post(
  '/checkins',
  auth,
  validate(checkInSchema),
  asyncHandler(async (req, res) => {
    const { poiId, note, images } = req.body;
    const poi = await prisma.pOI.findUnique({ where: { id: poiId } });
    if (!poi) throw new AppError('点位不存在', 404, 'NOT_FOUND');
    const checkIn = await prisma.checkIn.create({
      data: { poiId, userId: req.user!.userId, note: note || null, images: images || null },
      include: {
        poi: { select: { id: true, name: true } },
        user: { select: { id: true, name: true, avatar: true } },
      },
    });
    res.status(201).json(success({ checkIn }, '打卡成功'));
  })
);

/** 我的打卡记录 */
router.get(
  '/checkins/me',
  auth,
  asyncHandler(async (req, res) => {
    const checkIns = await prisma.checkIn.findMany({
      where: { userId: req.user!.userId },
      include: { poi: { select: { id: true, name: true, images: true, category: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(success({ checkIns }));
  })
);

/** 某个 POI 的打卡记录（最新 20 条） */
router.get(
  '/checkins',
  asyncHandler(async (req, res) => {
    const { poiId } = req.query as Record<string, string | undefined>;
    if (!poiId) throw new AppError('缺少 poiId 参数', 400, 'BAD_REQUEST');
    const checkIns = await prisma.checkIn.findMany({
      where: { poiId },
      include: { user: { select: { id: true, name: true, avatar: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(success({ checkIns }));
  })
);

/** 重算 POI 的平均分与评论数 */
async function recalcPoiRating(poiId: string) {
  const ratings = await prisma.comment.findMany({
    where: { poiId, rating: { not: null } },
    select: { rating: true },
  });
  const avg = ratings.length > 0 ? ratings.reduce((s, c) => s + (c.rating ?? 0), 0) / ratings.length : 0;
  await prisma.pOI.update({
    where: { id: poiId },
    data: { avgRating: Math.round(avg * 10) / 10, reviewCount: ratings.length },
  });
}

export default router;
