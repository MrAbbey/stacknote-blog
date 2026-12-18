'use client';

import Cookies from 'js-cookie';

export const TOKEN_COOKIE = 'sn_token';

/** 写入 Token Cookie：非 httpOnly、SameSite=Lax；记住我 30 天 max-age，否则会话 Cookie */
export function saveToken(token: string, rememberMe: boolean) {
  if (rememberMe) {
    Cookies.set(TOKEN_COOKIE, token, { sameSite: 'lax', path: '/', expires: 30, secure: typeof window !== 'undefined' && window.location.protocol === 'https:' });
  } else {
    Cookies.set(TOKEN_COOKIE, token, { sameSite: 'lax', path: '/', secure: typeof window !== 'undefined' && window.location.protocol === 'https:' });
  }
}

export function clearToken() {
  Cookies.remove(TOKEN_COOKIE, { path: '/' });
}

export function readToken(): string | undefined {
  return Cookies.get(TOKEN_COOKIE);
}
