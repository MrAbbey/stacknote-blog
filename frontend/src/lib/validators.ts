export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 120 && SLUG_RE.test(slug);
}

/** 仅允许站内相对路径，防开放重定向 */
export function safeRedirect(target: string | null | undefined, fallback = '/admin'): string {
  if (!target) return fallback;
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return fallback;
  return target;
}
