const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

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
