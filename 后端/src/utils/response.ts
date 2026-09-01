import type { ApiResponse } from '../types';

/** 统一成功响应 */
export const success = <T>(data: T, message = 'ok'): ApiResponse<T> => ({
  success: true,
  data,
  message,
  error: null,
});

/** 构造失败响应体（配合 res.status 使用） */
export const fail = (message: string, code = 'ERROR'): ApiResponse<never> => ({
  success: false,
  data: null,
  message,
  error: { code },
});
