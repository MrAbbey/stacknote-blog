'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronDown, Copy, Link2 } from 'lucide-react';
import { cn, Drawer } from '@/components/ui';
import type { TocItem } from '@/types';

function useScrollSpy(items: TocItem[]) {
  const [active, setActive] = useState<string>(items[0]?.id || '');
  useEffect(() => {
    if (!items.length) return;
    const headings = items.map((it) => document.getElementById(it.id)).filter(Boolean) as HTMLElement[];
    if (!headings.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [items]);
  return active;
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function TocList({ items, active, onPick }: { items: TocItem[]; active?: string; onPick?: () => void }) {
  return (
    <ul className="space-y-1">
      {items.map((it) => (
        <li key={it.id}>
          <button
            type="button"
            onClick={() => {
              scrollToId(it.id);
              onPick?.();
            }}
            className={cn(
              'block w-full border-l-2 py-1 text-left text-body-sm leading-snug transition-colors',
              it.level === 3 ? 'pl-6' : 'pl-3',
              active === it.id ? 'border-brand text-ink-primary' : 'border-transparent text-ink-muted hover:text-ink-primary',
            )}
          >
            {it.text}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 桌面（≥1280）：右侧 sticky 目录卡 + 滚动联动 */
export function TocSidebar({ items }: { items: TocItem[] }) {
  const active = useScrollSpy(items);
  if (!items.length) return null;
  return (
    <div className="rounded-card border border-line bg-surface-card p-4">
      <p className="mb-3 text-caption font-medium text-ink-muted">目录</p>
      <TocList items={items} active={active} />
    </div>
  );
}

/** 平板 / 手机：折叠条「目录 · N 个章节」；变体 bar 原地展开，mobile 弹出底部面板 */
export function TocBar({ items, variant }: { items: TocItem[]; variant: 'bar' | 'mobile' }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  if (variant === 'mobile') {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-between rounded-card border border-line bg-surface-card px-4 py-3 text-body text-ink-secondary"
        >
          <span className="inline-flex items-center gap-2">
            <Link2 className="h-4 w-4 text-accent" /> 目录 · {items.length} 个章节
          </span>
          <ChevronDown className="h-4 w-4 text-ink-muted" />
        </button>
        <Drawer open={open} onClose={() => setOpen(false)} title={`目录 · ${items.length} 个章节`} side="bottom">
          <div className="px-4 py-3">
            <TocList items={items} onPick={() => setOpen(false)} />
          </div>
        </Drawer>
      </>
    );
  }
  return (
    <div className="rounded-card border border-line bg-surface-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-3 text-body text-ink-secondary"
      >
        <span>目录 · {items.length} 个章节</span>
        <ChevronDown className={cn('h-4 w-4 text-ink-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-line px-4 py-3">
          <TocList items={items} />
        </div>
      )}
    </div>
  );
}

/** 分享卡：「分享这篇」+「复制文章链接」 */
export function ShareCard() {
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 忽略
    }
  }
  return (
    <div className="rounded-card border border-line bg-surface-card p-4">
      <p className="mb-3 text-caption font-medium text-ink-muted">分享这篇</p>
      <button
        type="button"
        onClick={copyLink}
        className="flex w-full items-center justify-center gap-2 rounded-btn-sm border border-line bg-surface-panel px-3 py-2 text-body-sm text-ink-secondary transition-colors hover:border-line-strong hover:text-ink-primary"
      >
        {copied ? <Check className="h-4 w-4 text-status-success" /> : <Copy className="h-4 w-4" />}
        {copied ? '已复制链接' : '复制文章链接'}
      </button>
    </div>
  );
}
