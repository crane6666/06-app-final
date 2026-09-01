const { AppError } = require('./error.middleware');

/**
 * Zod 请求体验证中间件
 * @param {import('zod').ZodSchema} schema
 */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const messages = result.error.errors.map((err) => `${err.path.join('.')}: ${err.message}`).join('; ');
      return next(new AppError(`请求参数错误: ${messages}`, 400, 'VALIDATION_ERROR'));
    }
    req.body = result.data;
    next();
  };
}

/**
 * Zod 查询参数验证中间件
 * @param {import('zod').ZodSchema} schema
 */
function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const messages = result.error.errors.map((err) => `${err.path.join('.')}: ${err.message}`).join('; ');
      return next(new AppError(`查询参数错误: ${messages}`, 400, 'VALIDATION_ERROR'));
    }
    req.query = result.data;
    next();
  };
}

/**
 * 异步路由包装器：自动 catch async 错误
 * @param {(req, res, next) => Promise<void>} fn
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { validate, validateQuery, asyncHandler };
