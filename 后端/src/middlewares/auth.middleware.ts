import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';
import { env } from '../config/env';
import type { JwtPayload } from '../types';

/** 从 Authorization: Bearer <token> 中解析并校验 JWT，通过后挂载 req.user */
export const auth = (req: Request, _res: Response, next: NextFunction): void => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return next(new AppError('未登录', 401, 'UNAUTHORIZED'));
  try {
    req.user = jwt.verify(token, env.jwtSecret) as JwtPayload;
    next();
  } catch {
    next(new AppError('登录已过期', 401, 'TOKEN_EXPIRED'));
  }
};

/** 要求管理员角色 */
export const adminOnly = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ success: false, data: null, message: '仅管理员可操作', error: { code: 'FORBIDDEN' } });
    return;
  }
  next();
};
