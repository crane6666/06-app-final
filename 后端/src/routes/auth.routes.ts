import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { AppError } from '../middlewares/error.middleware';
import { validate, asyncHandler } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// ============================================
// Zod 验证 Schemas
// ============================================

const registerSchema = z.object({
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(6, '密码至少 6 位').max(50),
  name: z.string().min(1, '用户名不能为空').max(50).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, '请输入密码'),
});

// ============================================
// JWT 工具函数
// ============================================

const generateToken = (userId: string, email: string, role: string): string => {
  return jwt.sign(
    { userId, email, role },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// ============================================
// 路由定义 (带 Swagger 注释)
// ============================================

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
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: "user@example.com" }
 *               password: { type: string, example: "password123" }
 *               name: { type: string, example: "张三" }
 *     responses:
 *       201: { description: 注册成功 }
 *       409: { description: 邮箱已存在 }
 */
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { email, password, name } = req.body;

    // 检查邮箱是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new AppError('该邮箱已被注册', 409, 'EMAIL_EXISTS');
    }

    // 密码哈希
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    // 生成 JWT
    const token = generateToken(user.id, user.email, user.role);

    res.status(201).json({
      success: true,
      data: { user, token },
      message: '注册成功',
      error: null,
    });
  })
);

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
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: 登录成功 }
 *       401: { description: 密码错误或用户不存在 }
 */
router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new AppError('邮箱或密码错误', 401, 'INVALID_CREDENTIALS');
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new AppError('邮箱或密码错误', 401, 'INVALID_CREDENTIALS');
    }

    // 检查用户是否被禁用
    if (!user.isActive) {
      throw new AppError('账户已被禁用', 403, 'ACCOUNT_DISABLED');
    }

    // 生成 JWT
    const token = generateToken(user.id, user.email, user.role);

    // 返回用户信息（不含密码）
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: { user: userWithoutPassword, token },
      message: '登录成功',
      error: null,
    });
  })
);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: 获取当前登录用户信息
 *     tags: [认证]
 *     security: [bearerAuth: []]
 *     responses:
 *       200: { description: 获取成功 }
 *       401: { description: 未登录 }
 */
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        isActive: true,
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

export default router;