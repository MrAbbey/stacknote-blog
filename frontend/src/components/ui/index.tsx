'use client';

import { cn } from '@/lib/cn';
import Link from 'next/link';
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronLeft, ChevronRight, Loader2, SearchX, X } from 'lucide-react';

export { cn };

// ---------------- Logo ----------------
export function Logo({ href = '/', compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="StackNote 首页">
      <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-brand text-[15px] font-bold text-white">S</span>
      {!compact && <span className="text-[16px] font-semibold tracking-tight text-ink-primary">StackNote</span>}
    </Link>
  );
}

// ---------------- Button ----------------
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'cyan' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}
const btnVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover active:bg-brand disabled:bg-brand/50',
  secondary: 'bg-surface-card text-ink-primary border border-line hover:border-line-strong hover:bg-surface-panel',
  ghost: 'bg-transparent text-ink-muted hover:bg-surface-panel hover:text-ink-primary',
  cyan: 'bg-transparent text-accent hover:underline px-0',
  danger: 'bg-status-danger text-white hover:bg-[#EF4444]',
};
const btnSizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-caption rounded-btn-sm',
  md: 'h-10 px-4 text-body rounded-btn',
  lg: 'h-11 px-5 text-body rounded-btn',
};
export function Button({ variant = 'primary', size = 'md', loading, fullWidth, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-base disabled:cursor-not-allowed disabled:opacity-60',
        btnVariants[variant],
        btnSizes[size],
        variant === 'cyan' && 'h-auto px-0',
        fullWidth && 'w-full',
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

// ---------------- Input / Textarea / Select ----------------
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  prefixIcon?: ReactNode;
  suffix?: ReactNode;
}
export function Input({ error, prefixIcon, suffix, className, ...rest }: InputProps) {
  return (
    <div className="relative w-full">
      {prefixIcon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted">{prefixIcon}</span>}
      <input
        className={cn(
          'h-10 w-full rounded-btn-sm border bg-surface-input px-3 text-body text-ink-primary placeholder:text-ink-faint transition-colors focus:outline-none focus:ring-2 focus:ring-brand/60',
          error ? 'border-status-danger' : 'border-line focus:border-line-strong',
          prefixIcon && 'pl-9',
          suffix && 'pr-10',
          className,
        )}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2">{suffix}</span>}
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}
export function Textarea({ error, className, ...rest }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'w-full rounded-btn-sm border bg-surface-input px-3 py-2.5 text-body text-ink-primary placeholder:text-ink-faint transition-colors focus:outline-none focus:ring-2 focus:ring-brand/60',
        error ? 'border-status-danger' : 'border-line focus:border-line-strong',
        className,
      )}
      aria-invalid={error ? true : undefined}
      {...rest}
    />
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}
export function Select({ error, className, children, ...rest }: SelectProps) {
  return (
    <div className="relative w-full">
      <select
        className={cn(
          'h-10 w-full appearance-none rounded-btn-sm border bg-surface-input px-3 pr-9 text-body text-ink-primary transition-colors focus:outline-none focus:ring-2 focus:ring-brand/60',
          error ? 'border-status-danger' : 'border-line focus:border-line-strong',
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}

export function Checkbox({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  return (
    <label className={cn('inline-flex cursor-pointer select-none items-center gap-2 text-body text-ink-muted', className)}>
      <input type="checkbox" className="h-4 w-4 rounded border-line bg-surface-input accent-[#FF5A36]" {...rest} />
      {label}
    </label>
  );
}

export function Switch({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-base',
        checked ? 'bg-brand' : 'bg-line',
      )}
    >
      <span className={cn('inline-block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[23px]' : 'translate-x-[3px]')} />
    </button>
  );
}

// ---------------- Badge / TagChip ----------------
export type BadgeVariant = 'published' | 'reviewing' | 'scheduled' | 'draft' | 'brand' | 'accent' | 'muted' | 'success' | 'warning' | 'danger' | 'info';
const badgeStyles: Record<BadgeVariant, string> = {
  published: 'text-status-published bg-status-published/10',
  reviewing: 'text-status-reviewing bg-brand-soft',
  scheduled: 'text-status-scheduled bg-status-scheduled/15',
  draft: 'text-status-draft bg-surface-panel',
  brand: 'text-white bg-brand',
  accent: 'text-accent bg-accent/10',
  muted: 'text-ink-muted bg-surface-panel',
  success: 'text-accent bg-accent/10',
  warning: 'text-status-reviewing bg-brand-soft',
  danger: 'text-status-danger bg-status-danger/10',
  info: 'text-accent bg-accent/10',
};
export function Badge({ variant = 'muted', children, className }: { variant?: BadgeVariant; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-caption font-medium leading-[18px]', badgeStyles[variant], className)}>
      {children}
    </span>
  );
}

export function statusBadgeVariant(displayStatus: string): BadgeVariant {
  switch (displayStatus) {
    case 'PUBLISHED':
      return 'published';
    case 'REVIEWING':
      return 'reviewing';
    case 'SCHEDULED':
      return 'scheduled';
    default:
      return 'draft';
  }
}

export function toneToBadgeVariant(tone: string): BadgeVariant {
  switch (tone) {
    case 'info':
      return 'info';
    case 'warning':
      return 'warning';
    case 'success':
      return 'success';
    default:
      return 'muted';
  }
}

export function TagChip({
  children,
  active,
  onClick,
  href,
  as = 'span',
  removable,
  onRemove,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  href?: string;
  as?: 'span' | 'button' | 'link';
  removable?: boolean;
  onRemove?: () => void;
  className?: string;
}) {
  const base = cn(
    'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-caption transition-colors',
    active ? 'bg-brand text-white font-medium' : 'bg-surface-panel text-ink-muted hover:text-ink-primary',
    className,
  );
  if (href) {
    return (
      <Link href={href} className={base}>
        {children}
      </Link>
    );
  }
  if (as === 'button' || onClick) {
    return (
      <button type="button" onClick={onClick} className={base} aria-pressed={active}>
        {children}
      </button>
    );
  }
  return (
    <span className={base}>
      {children}
      {removable && (
        <button type="button" onClick={onRemove} aria-label="移除标签" className="-mr-1 rounded-full p-0.5 hover:bg-white/10">
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}

export function Card({ children, className, id, as: Comp = 'div' }: { children: ReactNode; className?: string; id?: string; as?: 'div' | 'article' | 'section' | 'aside' }) {
  return (
    <Comp id={id} className={cn('rounded-card border border-line bg-surface-card', className)}>
      {children}
    </Comp>
  );
}

// ---------------- Avatar ----------------
const AVATAR_COLORS = ['#FF5A36', '#4CC9F0', '#9BE15D', '#B388FF', '#FFB020'];
export function Avatar({ src, name, size = 32, className }: { src?: string | null; name: string; size?: number; className?: string }) {
  const initial = (name || '?').trim().charAt(0);
  const color = AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full text-white', className)}
      style={{ width: size, height: size, backgroundColor: color, fontSize: Math.max(11, size * 0.42) }}
      aria-hidden
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="font-medium leading-none">{initial}</span>}
    </span>
  );
}

// ---------------- Breadcrumb ----------------
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="面包屑" className="flex flex-wrap items-center gap-1.5 text-caption text-ink-muted">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <span className="text-ink-faint">›</span>}
          {it.href ? (
            <Link href={it.href} className="hover:text-ink-primary">
              {it.label}
            </Link>
          ) : (
            <span className="text-ink-secondary">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

// ---------------- Skeleton / EmptyState ----------------
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-btn-sm bg-surface-panel', className)} />;
}

export function EmptyState({ icon, title, description, actions, className }: { icon?: ReactNode; title: string; description?: string; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface-card/60 px-6 py-12 text-center', className)}>
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-panel text-ink-muted">{icon ?? <SearchX className="h-6 w-6" />}</div>
      <p className="text-h-sm font-medium text-ink-primary">{title}</p>
      {description && <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">{description}</p>}
      {actions && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
    </div>
  );
}

// ---------------- Modal / Drawer ----------------
export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  const maxW = size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-3xl' : 'max-w-lg';
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={cn('sn-fade-in relative flex max-h-[90vh] w-full flex-col rounded-t-modal border border-line bg-surface-elevated shadow-pop sm:rounded-modal', maxW)}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lead font-semibold text-ink-primary">{title}</h2>
          <button type="button" onClick={onClose} aria-label="关闭" className="rounded-btn-sm p-1.5 text-ink-muted hover:bg-surface-panel hover:text-ink-primary">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, side = 'bottom', children, className }: { open: boolean; onClose: () => void; title?: string; side?: 'left' | 'right' | 'bottom'; children: ReactNode; className?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  const pos =
    side === 'left'
      ? 'left-0 top-0 h-full w-[280px] border-r'
      : side === 'right'
        ? 'right-0 top-0 h-full w-[280px] border-l'
        : 'bottom-0 left-0 w-full rounded-t-modal border-t max-h-[80vh]';
  return (
    <div className="fixed inset-0 z-[130]" role="dialog" aria-modal="true" aria-label={title || '面板'}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={cn('sn-fade-in absolute flex flex-col border-line bg-surface-elevated shadow-pop', pos, className)}>
        {title && (
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-body font-medium text-ink-primary">{title}</span>
            <button type="button" onClick={onClose} aria-label="关闭" className="rounded-btn-sm p-1.5 text-ink-muted hover:bg-surface-panel">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ---------------- Pagination ----------------
function pageList(page: number, totalPages: number): (number | '…')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < totalPages - 1) out.push('…');
  out.push(totalPages);
  return out;
}

export function Pagination({
  page,
  totalPages,
  onChange,
  variant = 'full',
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
  variant?: 'full' | 'compact' | 'prevNext';
}) {
  const total = Math.max(1, totalPages);
  if (variant === 'prevNext') {
    return (
      <div className="flex w-full items-center gap-3">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="flex h-10 flex-1 items-center justify-center gap-1 rounded-btn border border-line bg-surface-card text-body text-ink-secondary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> 上一页
        </button>
        <button
          type="button"
          disabled={page >= total}
          onClick={() => onChange(page + 1)}
          className="flex h-10 flex-1 items-center justify-center gap-1 rounded-btn border border-line bg-surface-card text-body text-ink-secondary disabled:cursor-not-allowed disabled:opacity-40"
        >
          下一页 <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    );
  }
  const items = variant === 'compact' ? [page] : pageList(page, total);
  return (
    <nav className="flex items-center gap-1.5" aria-label="分页">
      {variant === 'full' && (
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="inline-flex h-8 items-center gap-1 rounded-btn-sm border border-line bg-surface-card px-2.5 text-caption text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> 上一页
        </button>
      )}
      {items.map((it, i) =>
        it === '…' ? (
          <span key={`e${i}`} className="px-1 text-caption text-ink-faint">
            …
          </span>
        ) : (
          <button
            key={it}
            type="button"
            onClick={() => onChange(it)}
            aria-current={it === page ? 'page' : undefined}
            className={cn(
              'inline-flex h-8 min-w-8 items-center justify-center rounded-btn-sm px-2 text-caption transition-colors',
              it === page ? 'bg-brand font-semibold text-white' : 'bg-surface-panel text-ink-muted hover:text-ink-primary',
            )}
          >
            {it}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page >= total}
        onClick={() => onChange(page + 1)}
        className="inline-flex h-8 items-center gap-1 rounded-btn-sm border border-line bg-surface-card px-2.5 text-caption text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        下一页 <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </nav>
  );
}
