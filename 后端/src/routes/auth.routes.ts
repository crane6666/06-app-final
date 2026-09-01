import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { auth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { asyncHandler } from '../middlewares/validate.middleware';
import { AppError } from '../middlewares/error.middleware';
import { registerSchema, loginSchema } from '../validations/schemas';
import { success } from '../utils/response';
import { signToken } from '../utils/jwt';

const prisma = new PrismaClient();
const router = Router();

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
 *         description: 注册成功，返回用户与 token
 */
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { email, password, name } = req.body;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) throw new AppError('邮箱已注册', 409, 'EMAIL_EXISTS');
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashed, name: name || null },
      select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
    });
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json(success({ user, token }, '注册成功'));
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
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: 登录成功，返回 token
 */
router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError('邮箱或密码错误', 401, 'INVALID_CREDENTIALS');
    }
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const { password: _pw, ...u } = user;
    res.json(success({ user: u, token }, '登录成功'));
  })
);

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
router.get(
  '/me',
  auth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, email: true, name: true, avatar: true, role: true, createdAt: true },
    });
    res.json(success({ user }));
  })
);

export default router;
