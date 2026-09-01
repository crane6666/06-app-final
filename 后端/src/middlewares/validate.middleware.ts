import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from './error.middleware';

function parseOrThrow(schema: ZodSchema, data: unknown) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const formattedErrors = result.error.errors.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
    }));
    throw new AppError(
      `请求参数验证失败: ${formattedErrors.map((e) => `${e.field}: ${e.message}`).join(', ')}`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return result.data;
}

/** 校验请求体，验证通过后用解析结果替换 req.body */
export const validate =
  (schema: ZodSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = parseOrThrow(schema, req.body);
      next();
    } catch (error) {
      next(error);
    }
  };

/** 校验 query 参数，验证通过后用解析结果替换 req.query */
export const validateQuery =
  (schema: ZodSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.query = parseOrThrow(schema, req.query) as typeof req.query;
      next();
    } catch (error) {
      next(error);
    }
  };

/** 异步处理包装器：自动捕获路由处理函数中的异步错误 */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
