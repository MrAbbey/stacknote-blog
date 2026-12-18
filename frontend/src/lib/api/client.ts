import Cookies from 'js-cookie';
import type { FieldError, PageResult } from '@/types';

export class ApiError extends Error {
  code: string;
  status: number;
  fieldErrors?: FieldError[];

  constructor(code: string, message: string, status: number, fieldErrors?: FieldError[]) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export interface ApiOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
  token?: string | null;
  timeoutMs?: number;
  cache?: RequestCache;
}

export function isMockMode(): boolean {
  return process.env.NEXT_PUBLIC_API_MODE === 'mock';
}

export function getClientToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return Cookies.get('sn_token');
}

function getBase(): string {
  // 业务路径均以 /api/... 开头；浏览器端同源相对路径经 rewrites 代理，服务端直连后端源地址
  if (typeof window !== 'undefined') {
    return '';
  }
  const origin = (process.env.API_PROXY_TARGET || 'http://localhost:8080').replace(/\/$/, '');
  return origin;
}

const TOKEN_ERROR_CODES = new Set(['AUTH_TOKEN_MISSING', 'AUTH_TOKEN_INVALID', 'AUTH_TOKEN_EXPIRED', 'AUTH_TOKEN_REVOKED']);

/**
 * 统一处理后端令牌类 401：清理 Cookie sn_token，并跳转 /login?redirect=当前路径。
 * 登录页内的 401 仅由表单提示错误（防循环）；浏览器环境以外（服务端组件）不处理。
 */
function handleAuthFailure(status: number, code: string, path: string) {
  if (typeof window === 'undefined') return;
  if (status !== 401) return;
  if (!TOKEN_ERROR_CODES.has(code)) return;
  if (path.startsWith('/api/auth/login')) return;
  if (window.location.pathname === '/login') return;
  Cookies.remove('sn_token', { path: '/' });
  const current = window.location.pathname + window.location.search;
  window.location.replace(`/login?redirect=${encodeURIComponent(current)}`);
}

/** 统一请求入口：解包 ApiResponse.data，错误归一为 ApiError */
export async function apiFetch<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, token, timeoutMs = 15000, cache } = opts;
  const effectiveToken = token ?? (auth ? getClientToken() : undefined);

  if (isMockMode()) {
    const { mockDispatch } = await import('@/mocks/handlers');
    try {
      return await mockDispatch<T>(method, path, body, effectiveToken ?? undefined);
    } catch (e: any) {
      if (auth && e && typeof e.status === 'number' && typeof e.code === 'string') {
        handleAuthFailure(e.status, e.code, path);
      }
      throw e;
    }
  }

  const url = `${getBase()}${path}`;
  const headers: Record<string, string> = {};
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (effectiveToken) headers['Authorization'] = `Bearer ${effectiveToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal: controller.signal,
      cache: cache ?? 'no-store',
    });
  } catch (e) {
    clearTimeout(timer);
    if ((e as Error).name === 'AbortError') {
      throw new ApiError('NETWORK_TIMEOUT', '请求超时，请稍后重试', 0);
    }
    throw new ApiError('NETWORK_ERROR', '网络异常，请稍后重试', 0);
  } finally {
    clearTimeout(timer);
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok || !json || json.code !== 'OK') {
    const code = json?.code || `HTTP_${res.status}`;
    const message = json?.message || '请求失败，请稍后重试';
    const fieldErrors: FieldError[] | undefined = json?.data?.fieldErrors;
    if (auth) handleAuthFailure(res.status, code, path);
    throw new ApiError(code, message, res.status, fieldErrors);
  }
  return json.data as T;
}

/** 文件下载（导出 CSV）：带 Bearer，返回 Blob 与文件名 */
export async function apiDownload(path: string, params: Record<string, string | number | undefined>, token?: string | null): Promise<{ blob: Blob; filename: string }> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const query = qs.toString();
  const fullPath = query ? `${path}?${query}` : path;
  const effectiveToken = token ?? getClientToken();

  if (isMockMode()) {
    const { mockExport } = await import('@/mocks/handlers');
    try {
      return await mockExport(fullPath, effectiveToken ?? undefined);
    } catch (e: any) {
      if (e && typeof e.code === 'string' && typeof e.status === 'number') {
        handleAuthFailure(e.status, e.code, path);
        throw new ApiError(e.code, e.message || '导出失败，请稍后重试', e.status);
      }
      throw e;
    }
  }

  const url = `${getBase()}${fullPath}`;
  const headers: Record<string, string> = {};
  if (effectiveToken) headers['Authorization'] = `Bearer ${effectiveToken}`;
  let res: Response;
  try {
    res = await fetch(url, { headers, cache: 'no-store' });
  } catch {
    throw new ApiError('NETWORK_ERROR', '网络异常，请稍后重试', 0);
  }
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || !contentType.includes('text/csv')) {
    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    const errCode = json?.code || `HTTP_${res.status}`;
    if (res.status === 401) handleAuthFailure(res.status, errCode, path);
    throw new ApiError(errCode, json?.message || '导出失败，请稍后重试', res.status);
  }
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename="?([^";]+)"?/);
  const filename = m ? m[1] : `stacknote-posts-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.csv`;
  const blob = await res.blob();
  return { blob, filename };
}

export function pageOf<T>(items: T[], page: number, size: number): PageResult<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, page), totalPages);
  const start = (p - 1) * size;
  return { items: items.slice(start, start + size), page: p, size, total, totalPages, hasNext: p < totalPages };
}
