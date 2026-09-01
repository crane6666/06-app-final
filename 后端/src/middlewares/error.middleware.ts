import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

/**
 * 自定义应用错误类
 * 用于区分已知业务错误和未知系统错误
 */
export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 全局错误处理中间件
 * 捕获所有未处理的错误并返回统一格式的响应
 * 必须放在所有路由之后
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // 默认错误信息
  let statusCode = 500;
  let message = '服务器内部错误';
  let errorCode = 'INTERNAL_ERROR';

  // 处理自定义 AppError
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorCode = err.code;
  }

  // 处理 Prisma 错误
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as any;
    if (prismaError.code === 'P2002') {
      statusCode = 409;
      message = '数据已存在（唯一性冲突）';
      errorCode = 'DUPLICATE_ENTRY';
    } else if (prismaError.code === 'P2025') {
      statusCode = 404;
      message = '记录未找到';
      errorCode = 'NOT_FOUND';
    }
  }

  // 记录错误日志
  logger.error({
    message: err.message,
    stack: err.stack,
    code: errorCode,
    path: req.path,
    method: req.method,
    statusCode,
    body: req.body,
    query: req.query,
    params: req.params,
  });

  // 返回统一格式的错误响应
  res.status(statusCode).json({
    success: false,
    data: null,
    message,
    error: {
      code: errorCode,
      ...(process.env.NODE_ENV === 'development' && {
        stack: err.stack,
        originalError: err.message,
      }),
    },
  });
};