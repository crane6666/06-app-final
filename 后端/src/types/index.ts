import type { User as PrismaUser } from '@prisma/client';

/** JWT 载荷（签发与校验共用） */
export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

/** 登录/注册后返回的用户公开信息 */
export type PublicUser = Pick<
  PrismaUser,
  'id' | 'email' | 'name' | 'role' | 'avatar' | 'createdAt'
>;

/** 统一成功响应体 */
export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
  error: null;
}

/** 统一失败响应体 */
export interface ApiFailure {
  success: false;
  data: null;
  message: string;
  error: { code: string };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

/** 分页信息 */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// 扩展 Express Request：验证通过的请求上挂载当前用户
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
