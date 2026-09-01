import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middlewares/validate.middleware';
import { AppError } from '../middlewares/error.middleware';
import { success } from '../utils/response';

const prisma = new PrismaClient();
const router = Router();

/** 路线列表（按点赞排序，含站点） */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const routes = await prisma.route.findMany({
      where: { isActive: true },
      orderBy: { likes: 'desc' },
      include: {
        stops: {
          orderBy: { order: 'asc' },
          include: { poi: { select: { id: true, name: true, images: true, latitude: true, longitude: true } } },
        },
        _count: { select: { stops: true } },
      },
    });
    res.json(success({ routes }));
  })
);

/** 路线详情 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const route = await prisma.route.findUnique({
      where: { id: req.params.id },
      include: {
        stops: {
          orderBy: { order: 'asc' },
          include: { poi: { include: { category: { select: { id: true, name: true, icon: true } } } } },
        },
      },
    });
    if (!route || !route.isActive) throw new AppError('路线不存在', 404, 'NOT_FOUND');
    res.json(success({ route }));
  })
);

export default router;
