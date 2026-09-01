import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middlewares/validate.middleware';
import { AppError } from '../middlewares/error.middleware';
import { success } from '../utils/response';

const prisma = new PrismaClient();
const router = Router();

/** 校门 → 建筑 → 楼层 → 店铺 的完整层级 include */
const gateInclude = {
  buildings: {
    orderBy: { sort: 'asc' as const },
    include: {
      floors: {
        orderBy: { sort: 'asc' as const },
        include: {
          pois: {
            where: { isActive: true },
            orderBy: { createdAt: 'asc' as const },
            include: { category: { select: { id: true, name: true, color: true } } },
          },
        },
      },
    },
  },
  spots: {
    where: { isActive: true },
    include: { category: { select: { id: true, name: true, color: true } } },
  },
};

/** 全部校门（含建筑/楼层/店铺完整层级 + 直属散点） */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const gates = await prisma.gate.findMany({
      orderBy: { sort: 'asc' },
      include: gateInclude,
    });
    // spots 关系会带回所有 gateId 匹配的 POI（含建筑内店铺），只保留无楼层归属的散点
    res.json(success({
      gates: gates.map((g) => ({ ...g, spots: g.spots.filter((s) => !s.floorId) })),
    }));
  })
);

/** 单个校门详情 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const gate = await prisma.gate.findUnique({
      where: { id: req.params.id },
      include: gateInclude,
    });
    if (!gate) throw new AppError('校门不存在', 404, 'NOT_FOUND');
    res.json(success({ gate: { ...gate, spots: gate.spots.filter((s) => !s.floorId) } }));
  })
);

export default router;
