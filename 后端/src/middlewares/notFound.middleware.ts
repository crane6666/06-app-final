import { Request, Response } from 'express';

/**
 * 404 路由不存在处理中间件
 * 放在所有路由之后，捕获未匹配的请求
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    data: null,
    message: `路由不存在: ${req.method} ${req.originalUrl}`,
    error: {
      code: 'ROUTE_NOT_FOUND',
    },
  });
};