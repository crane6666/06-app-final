// 开发环境默认连本地后端；生产环境必须由 VITE_API_BASE_URL 显式配置，
// 未配置时置空并短路请求（避免向 localhost 发无效请求），DataContext 会自动回退到内置静态数据。
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://localhost:3000' : '');

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function authHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem('ysu-token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string;
  error: { code: string } | null;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!BASE_URL) throw new ApiError('当前为离线数据模式', 0, 'OFFLINE');
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...options.headers,
    },
  });

  let body: ApiEnvelope<T>;
  try {
    body = await res.json();
  } catch {
    throw new ApiError('服务响应异常', res.status, 'BAD_RESPONSE');
  }

  if (!res.ok || !body.success) {
    throw new ApiError(body.message || '请求失败', res.status, body.error?.code || 'ERROR');
  }
  return body.data;
}

export function getApiBaseUrl() {
  return BASE_URL;
}

export function isApiConfigured(): boolean {
  return Boolean(import.meta.env.VITE_API_BASE_URL);
}
