import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { AppError } from '../middlewares/error.middleware';
import { validate, asyncHandler } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// ============================================
// Zod Schemas
// ============================================

const createPostSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  content: z.string().max(10000).optional(),
  published: z.boolean().default(false),
});

const updatePostSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.string().max(10000).optional(),
  published: z.boolean().optional(),
});

// ============================================
// 文章路由
// ============================================

/**
 * @swagger
 * /posts:
 *   get:
 *     summary: 获取文章列表
 *     tags: [文章]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: published
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: 获取成功 }
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
    const publishedOnly = req.query.published === 'true';
    const skip = (page - 1) * limit;

    const where = publishedOnly ? { published: true } : {};

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.post.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        posts,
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
 * /posts/{id}:
 *   get:
 *     summary: 获取单篇文章
 *     tags: [文章]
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

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });

    if (!post) {
      throw new AppError('文章不存在', 404, 'POST_NOT_FOUND');
    }

    res.json({
      success: true,
      data: { post },
      message: '获取成功',
      error: null,
    });
  })
);

/**
 * @swagger
 * /posts:
 *   post:
 *     summary: 创建文章 (需登录)
 *     tags: [文章]
 *     security: [bearerAuth: []]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               content: { type: string }
 *               published: { type: boolean }
 *     responses:
 *       201: { description: 创建成功 }
 */
router.post(
  '/',
  authenticate,
  validate(createPostSchema),
  asyncHandler(async (req, res) => {
    const { title, content, published } = req.body;

    const post = await prisma.post.create({
      data: {
        title,
        content,
        published,
        authorId: req.user!.id,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      data: { post },
      message: '创建成功',
      error: null,
    });
  })
);

/**
 * @swagger
 * /posts/{id}:
 *   put:
 *     summary: 更新文章 (需登录，仅作者)
 *     tags: [文章]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: 更新成功 }
 */
router.put(
  '/:id',
  authenticate,
  validate(updatePostSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // 检查文章是否存在并属于当前用户
    const existing = await prisma.post.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError('文章不存在', 404, 'POST_NOT_FOUND');
    }

    if (existing.authorId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new AppError('无权修改此文章', 403, 'FORBIDDEN');
    }

    const updated = await prisma.post.update({
      where: { id },
      data: req.body,
      include: {
        author: {
          select: { id: true, name: true },
        },
      },
    });

    res.json({
      success: true,
      data: { post: updated },
      message: '更新成功',
      error: null,
    });
  })
);

/**
 * @swagger
 * /posts/{id}:
 *   delete:
 *     summary: 删除文章 (需登录，仅作者或管理员)
 *     tags: [文章]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: 删除成功 }
 */
router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const existing = await prisma.post.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError('文章不存在', 404, 'POST_NOT_FOUND');
    }

    if (existing.authorId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new AppError('无权删除此文章', 403, 'FORBIDDEN');
    }

    await prisma.post.delete({ where: { id } });

    res.json({
      success: true,
      data: null,
      message: '删除成功',
      error: null,
    });
  })
);

export default router;