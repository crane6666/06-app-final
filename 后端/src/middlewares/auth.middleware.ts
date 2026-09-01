import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { AppError } from './error.middleware';

const prisma = new PrismaClient();

// 扩展 Express Request 类型，添加 user 属性
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
      };
    }
  }
}

/**
 * JWT 认证中间件
 * 验证请求头中的 Bearer Token
 * 使用方式: router.get('/profile', authenticate, getProfile)
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 从请求头获取 Token
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('未提供认证令牌', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.substring(7); // 移除 'Bearer ' 前缀

    // 验证 JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string;
      email: string;
      role: string;
    };

    // 将用户信息附加到请求对象
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('无效的认证令牌', 401, 'INVALID_TOKEN'));
      return;
    }
    if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('认证令牌已过期', 401, 'TOKEN_EXPIRED'));
      return;
    }
    next(error);
  }
};

/**
 * 管理员权限检查中间件
 * 必须在 authenticate 之后使用
 * 使用方式: router.get('/admin', authenticate, requireAdmin, adminHandler)
 */
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.user?.role !== 'ADMIN') {
    next(new AppError('需要管理员权限', 403, 'FORBIDDEN'));
    return;
  }
  next();
};