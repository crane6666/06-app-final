import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { validateQuery, asyncHandler } from '../middlewares/validate.middleware';
import { nearbySchema } from '../validations/schemas';
import { success } from '../utils/response';
import { calcWalkTime, walkTimeStr } from '../utils/geo';

const prisma = new PrismaClient();
const router = Router();

/** 优惠活动日历（dayGroup 分组由前端处理） */
router.get(
  '/promotions',
  asyncHandler(async (_req, res) => {
    const promotions = await prisma.promotion.findMany({ orderBy: { sort: 'asc' } });
    res.json(success({ promotions }));
  })
);

/** 附近 POI（按步行时间排序） */
router.get(
  '/nearby',
  validateQuery(nearbySchema),
  asyncHandler(async (req, res) => {
    const { lat, lng, limit } = req.query as unknown as { lat: number; lng: number; limit?: number };
    const pois = await prisma.pOI.findMany({
      where: { isActive: true, latitude: { not: null }, longitude: { not: null } },
      include: { category: { select: { id: true, name: true, icon: true, color: true } } },
    });
    const withTime = pois
      .map((poi) => {
        const t = calcWalkTime(lat, lng, poi.latitude ?? 0, poi.longitude ?? 0);
        return { ...poi, ...t, walkTimeStr: walkTimeStr(t.walkTime) };
      })
      .sort((a, b) => a.walkTime - b.walkTime)
      .slice(0, limit ?? 20);
    res.json(success({ pois: withTime }));
  })
);

/** 评分排行榜 */
router.get(
  '/rankings/rating',
  asyncHandler(async (req, res) => {
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit)) || 20));
    const pois = await prisma.pOI.findMany({
      where: { isActive: true, avgRating: { gt: 0 } },
      orderBy: [{ avgRating: 'desc' }, { reviewCount: 'desc' }],
      take: limit,
      include: { category: { select: { id: true, name: true, icon: true } }, _count: { select: { comments: true } } },
    });
    res.json(success({ pois }));
  })
);

/** 打卡排行榜 */
router.get(
  '/rankings/checkin',
  asyncHandler(async (req, res) => {
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit)) || 20));
    const pois = await prisma.pOI.findMany({
      where: { isActive: true },
      orderBy: { checkIns: { _count: 'desc' } },
      take: limit,
      include: { category: { select: { id: true, name: true, icon: true } }, _count: { select: { checkIns: true } } },
    });
    res.json(success({ pois }));
  })
);

/** 首页聚合：分类 + 热门/最新 POI + 路线 */
router.get(
  '/home',
  asyncHandler(async (_req, res) => {
    const [categories, hotPois, newPois, routes] = await Promise.all([
      prisma.category.findMany({
        orderBy: { sort: 'asc' },
        select: { id: true, name: true, icon: true, color: true, _count: { select: { pois: true } } },
      }),
      prisma.pOI.findMany({
        where: { isActive: true },
        orderBy: { avgRating: 'desc' },
        take: 8,
        include: { category: { select: { name: true, icon: true } }, _count: { select: { comments: true } } },
      }),
      prisma.pOI.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { category: { select: { name: true, icon: true } }, _count: { select: { comments: true } } },
      }),
      prisma.route.findMany({
        where: { isActive: true },
        orderBy: { likes: 'desc' },
        take: 4,
        include: { _count: { select: { stops: true } } },
      }),
    ]);
    res.json(success({ categories, hotPois, newPois, routes }));
  })
);

export default router;
