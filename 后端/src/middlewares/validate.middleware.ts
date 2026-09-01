import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { AppError } from './error.middleware';

/**
 * Zod 请求验证中间件
 * 自动验证请求体并格式化错误信息
 * 
 * 使用方式:
 * router.post('/register', validate(registerSchema), registerHandler)
 */
export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const result = schema.safeParse(req.body);

      if (!result.success) {
        // 格式化 Zod 错误信息
        const formattedErrors = result.error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        throw new AppError(
          `请求参数验证失败: ${formattedErrors.map(e => `${e.field}: ${e.message}`).join(', ')}`,
          400,
          'VALIDATION_ERROR'
        );
      }

      // 用验证后的数据替换 req.body
      req.body = result.data;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * 异步处理包装器
 * 自动捕获路由处理函数中的异步错误
 * 
 * 使用方式:
 * router.get('/', asyncHandler(async (req, res) => { ... }))
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};