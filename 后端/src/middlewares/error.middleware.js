const { logger } = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = '服务器内部错误';
  let errorCode = 'INTERNAL_ERROR';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorCode = err.code;
  }

  // Prisma 已知错误
  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2002') {
      statusCode = 409;
      message = '数据已存在';
      errorCode = 'DUPLICATE_ENTRY';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = '记录不存在';
      errorCode = 'NOT_FOUND';
    }
  }

  // Zod 验证错误兜底
  if (err.name === 'ZodError') {
    statusCode = 400;
    message = `参数错误: ${err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ')}`;
    errorCode = 'VALIDATION_ERROR';
  }

  logger.error({
    message: err.message,
    stack: err.stack,
    code: errorCode,
    path: req.path,
    method: req.method,
    statusCode,
  });

  res.status(statusCode).json({
    success: false,
    data: null,
    message,
    error: {
      code: errorCode,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
}

module.exports = { AppError, errorHandler };
