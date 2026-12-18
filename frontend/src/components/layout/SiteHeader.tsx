'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { Button, Drawer, Logo, cn } from '@/components/ui';

const NAV = [
  { label: '文章', href: '/' },
  { label: '专题', href: '/topics' },
  { label: '归档', href: '/archive' },
  { label: '关于', href: '/about' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [kw, setKw] = useState('');

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = kw.trim();
    if (!q) return;
    setMobileOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function isActive(href: string) {
    if (href === '/') return pathname === '/' || pathname.startsWith('/posts');
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface-base/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-container items-center gap-6 px-4 sm:px-6 lg:px-10">
        <Logo />
        <nav className="hidden items-center gap-6 text-body text-ink-muted sm:flex" aria-label="主导航">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cn('transition-colors hover:text-ink-primary', isActive(n.href) && 'font-medium text-ink-primary')}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <form onSubmit={submitSearch} className="relative hidden w-[200px] md:block lg:w-[240px]" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder={pathname === '/' ? '搜索文章、标签…' : '搜索…'}
              aria-label="搜索文章、标签"
              className="h-9 w-full rounded-btn-sm border border-line bg-surface-input pl-9 pr-3 text-body-sm text-ink-primary placeholder:text-ink-faint focus:border-line-strong focus:outline-none focus:ring-2 focus:ring-brand/60"
            />
          </form>
          <Link
            href="/#subscribe"
            className="hidden h-9 items-center rounded-btn-sm bg-brand px-4 text-body-sm font-medium text-white transition-colors hover:bg-brand-hover sm:inline-flex"
          >
            订阅
          </Link>
          <Link
            href="/search"
            aria-label="搜索"
            className="inline-flex h-9 w-9 items-center justify-center rounded-btn-sm border border-line bg-surface-card text-ink-muted md:hidden"
          >
            <Search className="h-4 w-4" />
          </Link>
          <button
            type="button"
            aria-label="打开导航菜单"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-btn-sm border border-line bg-surface-card text-ink-muted sm:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} side="right" title="导航">
        <div className="flex flex-col gap-1 p-4">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setMobileOpen(false)}
              className={cn('rounded-btn px-3 py-2.5 text-body', isActive(n.href) ? 'bg-surface-card text-ink-primary' : 'text-ink-muted hover:bg-surface-panel')}
            >
              {n.label}
            </Link>
          ))}
          <form onSubmit={submitSearch} className="mt-3 flex items-center gap-2" role="search">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
              <input
                value={kw}
                onChange={(e) => setKw(e.target.value)}
                placeholder="搜索文章、标签…"
                aria-label="搜索文章、标签"
                className="h-10 w-full rounded-btn-sm border border-line bg-surface-input pl-9 pr-3 text-body text-ink-primary placeholder:text-ink-faint focus:border-line-strong focus:outline-none"
              />
            </div>
            <Button type="submit" size="md">搜索</Button>
          </form>
          <Link
            href="/#subscribe"
            onClick={() => setMobileOpen(false)}
            className="mt-3 inline-flex h-10 items-center justify-center rounded-btn bg-brand text-body font-medium text-white"
          >
            订阅
          </Link>
          <button type="button" className="sr-only" onClick={() => setMobileOpen(false)} aria-label="关闭菜单">
            <X className="h-4 w-4" />
          </button>
        </div>
      </Drawer>
    </header>
  );
}
