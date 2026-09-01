// ============================================
// 全局类型定义
// ============================================

/**
 * API 统一响应结构
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data: T | null;
  message: string;
  error: {
    code: string;
    details?: any;
  } | null;
}

/**
 * JWT Payload 结构
 */
export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

/**
 * 分页查询参数
 */
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

/**
 * 分页响应结构
 */
export interface PaginationResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}