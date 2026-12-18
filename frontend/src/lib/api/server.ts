import { cookies } from 'next/headers';
import { apiFetch, type ApiOptions } from '@/lib/api/client';

/** 服务端组件专用：读取 Cookie sn_token 并转发 Bearer */
export async function serverApi<T>(path: string, opts: Omit<ApiOptions, 'token'> = {}): Promise<T> {
  const store = await cookies();
  const token = store.get('sn_token')?.value;
  return apiFetch<T>(path, { ...opts, token });
}

export async function getServerToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get('sn_token')?.value;
}
