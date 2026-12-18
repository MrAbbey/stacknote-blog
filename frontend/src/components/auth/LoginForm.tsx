'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { login } from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/client';
import { readToken, saveToken } from '@/lib/auth/session';
import { isValidEmail, safeRedirect } from '@/lib/validators';
import { PLACEHOLDER_TIP } from '@/lib/constants';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  // 已登录访问 /login → 跳转后台（或 redirect 指定的站内路径）
  useEffect(() => {
    if (readToken()) {
      router.replace(safeRedirect(searchParams.get('redirect'), '/admin'));
    }
  }, [router, searchParams]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!email.trim()) next.email = '请输入邮箱';
    else if (!isValidEmail(email)) next.email = '邮箱格式不正确';
    if (!password) next.password = '请输入密码';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await login(email.trim(), password, rememberMe);
      saveToken(res.token, rememberMe);
      const target = safeRedirect(searchParams.get('redirect'), '/admin');
      router.replace(target);
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldErrors = err.fieldErrors || [];
        const eMap: typeof errors = {};
        fieldErrors.forEach((f) => {
          if (f.field === 'email') eMap.email = f.message;
          if (f.field === 'password') eMap.password = f.message;
        });
        if (err.code === 'AUTH_INVALID_CREDENTIALS') eMap.form = '邮箱或密码错误';
        else if (err.code === 'AUTH_ACCOUNT_DISABLED') eMap.form = '账号已被禁用';
        else if (!Object.keys(eMap).length) eMap.form = err.message;
        setErrors(eMap);
      } else {
        setErrors({ form: '网络异常，请稍后重试' });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[400px] rounded-card-lg border border-line bg-surface-card p-6 sm:p-8">
      <h1 className="text-h-xl font-bold text-ink-primary">登录作者后台</h1>
      <p className="mt-1.5 text-body-sm text-ink-muted">使用 StackNote 作者账号继续</p>

      {errors.form && (
        <div role="alert" className="mt-4 rounded-btn-sm border border-status-danger/40 bg-status-danger/10 px-3 py-2 text-body-sm text-[#FCA5A5]">
          {errors.form}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-caption text-ink-muted">
            邮箱
          </label>
          <Input
            id="login-email"
            type="email"
            placeholder="you@stacknote.dev"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          {errors.email && <p className="mt-1 text-caption text-status-danger">{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-caption text-ink-muted">
            密码
          </label>
          <Input
            id="login-password"
            type={showPwd ? 'text' : 'password'}
            placeholder="请输入密码"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            suffix={
              <button type="button" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? '隐藏密码' : '显示密码'} className="text-ink-muted hover:text-ink-primary">
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
          {errors.password && <p className="mt-1 text-caption text-status-danger">{errors.password}</p>}
        </div>

        <div className="flex items-center justify-between">
          <Checkbox label="记住我" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
          <a href="/forgot-password" className="text-caption text-accent hover:underline">
            忘记密码？
          </a>
        </div>

        <Button type="submit" fullWidth size="lg" loading={loading}>
          登录
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-caption text-ink-faint">
        <span className="h-px flex-1 bg-line" />
        或
        <span className="h-px flex-1 bg-line" />
      </div>

      <Button type="button" variant="secondary" fullWidth onClick={() => toast(PLACEHOLDER_TIP, 'info')}>
        企业微信登录
      </Button>

      <p className="mt-5 text-center text-caption text-ink-muted">
        还不是作者？{' '}
        <button type="button" onClick={() => toast(PLACEHOLDER_TIP, 'info')} className="text-ink-secondary hover:text-brand">
          申请成为作者
        </button>
      </p>
    </div>
  );
}
