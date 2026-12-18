'use client';

import { useState } from 'react';
import { Button, Input, cn } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { subscribe } from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/client';
import { isValidEmail } from '@/lib/validators';

type Variant = 'update' | 'topic' | 'weekly';

export function SubscribeForm({
  variant,
  topicSlug,
  buttonLabel,
  className,
}: {
  variant: Variant;
  topicSlug?: string;
  buttonLabel?: string;
  className?: string;
}) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ already: boolean } | null>(null);
  const [expanded, setExpanded] = useState(variant !== 'weekly');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('请输入正确的邮箱地址');
      return;
    }
    setLoading(true);
    try {
      const type = variant === 'update' ? 'UPDATE' : variant === 'topic' ? 'TOPIC' : 'WEEKLY';
      const res = await subscribe(email.trim(), type, topicSlug);
      setDone({ already: res.alreadySubscribed });
      toast(res.alreadySubscribed ? '该邮箱已订阅' : '订阅成功，感谢关注！', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : '订阅失败，请稍后重试';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  if (variant === 'weekly' && !expanded) {
    return (
      <Button variant="secondary" fullWidth onClick={() => setExpanded(true)} className={className}>
        {buttonLabel || '订阅每周精选'}
      </Button>
    );
  }

  if (done) {
    return (
      <div className={cn('rounded-btn border border-status-success/40 bg-status-success/10 px-3 py-2.5 text-body-sm text-[#6EE7B7]', className)} role="status">
        {done.already ? '该邮箱已订阅，感谢关注！' : '订阅成功，感谢关注！'}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={cn('space-y-2', className)} noValidate>
      <label className="sr-only" htmlFor={`sub-${variant}-${topicSlug || ''}`}>
        邮箱地址
      </label>
      <Input
        id={`sub-${variant}-${topicSlug || ''}`}
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error || undefined}
        autoComplete="email"
      />
      {error && <p className="text-caption text-status-danger">{error}</p>}
      <Button type="submit" variant="primary" fullWidth loading={loading}>
        {buttonLabel || (variant === 'topic' ? '订阅专题' : '订阅')}
      </Button>
    </form>
  );
}
