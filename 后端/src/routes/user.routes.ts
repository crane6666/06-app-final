import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { AppError } from '../middlewares/error.middleware';
import { validate, asyncHandler } from '../middlewares/validate.middleware';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// ============================================
// Zod Schemas
// ============================================

const updateUserSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  avatar: z.string().url().optional().or(z.literal('')),
});

// ============================================
// 用户路由
// ============================================

/**
 * @swagger
 * /users:
 *   get:
 *     summary: 获取用户列表 (管理员)
 *     tags: [用户]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: 获取成功 }
 */
router.get(
  '/',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      message: '获取成功',
      error: null,
    });
  })
);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: 获取单个用户信息
 *     tags: [用户]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: 获取成功 }
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('用户不存在', 404, 'USER_NOT_FOUND');
    }

    res.json({
      success: true,
      data: { user },
      message: '获取成功',
      error: null,
    });
  })
);

/**
 * @swagger
 * /users/profile:
 *   put:
 *     summary: 更新当前用户信息
 *     tags: [用户]
 *     security: [bearerAuth: []]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               avatar: { type: string }
 *     responses:
 *       200: { description: 更新成功 }
 */
router.put(
  '/profile',
  authenticate,
  validate(updateUserSchema),
  asyncHandler(async (req, res) => {
    const { name, avatar } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: { name, avatar },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        updatedAt: true,
      },
    });

    res.json({
      success: true,
      data: { user: updated },
      message: '更新成功',
      error: null,
    });
  })
);

export default router;