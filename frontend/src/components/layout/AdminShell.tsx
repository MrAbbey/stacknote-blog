'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  FileEdit,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  PenSquare,
  Settings,
  Tags,
  User as UserIcon,
} from 'lucide-react';
import { Avatar, Drawer, Logo, cn } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { clearToken, readToken } from '@/lib/auth/session';
import { getMe, logout } from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/client';
import type { UserMe } from '@/types';

const AdminUserContext = createContext<UserMe | null>(null);
export function useAdminUser() {
  return useContext(AdminUserContext);
}

interface NavItem {
  label: string;
  short: string;
  href: string;
  icon: ReactNode;
  group: 'content' | 'data';
}
const NAV_ITEMS: NavItem[] = [
  { label: '工作台', short: '概览', href: '/admin', icon: <LayoutDashboard className="h-[18px] w-[18px]" />, group: 'content' },
  { label: '文章管理', short: '文章', href: '/admin/posts', icon: <FileText className="h-[18px] w-[18px]" />, group: 'content' },
  { label: '新建文章', short: '新建', href: '/admin/posts/new', icon: <PenSquare className="h-[18px] w-[18px]" />, group: 'content' },
  { label: '草稿箱', short: '草稿', href: '/admin/drafts', icon: <FileEdit className="h-[18px] w-[18px]" />, group: 'content' },
  { label: '分类标签', short: '分类', href: '/admin/categories', icon: <Tags className="h-[18px] w-[18px]" />, group: 'content' },
  { label: '数据统计', short: '统计', href: '/admin/analytics', icon: <BarChart3 className="h-[18px] w-[18px]" />, group: 'data' },
  { label: '设置', short: '设置', href: '/admin/settings', icon: <Settings className="h-[18px] w-[18px]" />, group: 'data' },
];

function isNavActive(pathname: string, href: string) {
  if (href === '/admin') return pathname === '/admin';
  if (href === '/admin/posts') return pathname === '/admin/posts' || /^\/admin\/posts\/\d+\/edit$/.test(pathname);
  return pathname === href || pathname.startsWith(`${href}/`);
}

const EDITOR_RE = /^\/admin\/posts\/(new|[^/]+\/edit)$/;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<UserMe | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isEditor = EDITOR_RE.test(pathname);
  const isOverview = pathname === '/admin';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!readToken()) {
        router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        return;
      }
      try {
        const me = await getMe();
        if (!cancelled) setUser(me);
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          clearToken();
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // 登出接口幂等，失败也继续清理
    }
    clearToken();
    toast('已退出登录', 'success');
    router.replace('/login');
  }

  if (isEditor) {
    return <AdminUserContext.Provider value={user}>{children}</AdminUserContext.Provider>;
  }

  return (
    <AdminUserContext.Provider value={user}>
      <div className="min-h-screen bg-surface-base">
        {/* 桌面侧栏（≥1280） */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[224px] flex-col border-r border-line bg-surface-base lg:flex">
          <div className="flex h-16 items-center px-5">
            <Logo href="/admin" />
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="后台导航">
            <p className="px-2 pb-1.5 pt-2 text-caption text-ink-faint">内容</p>
            {NAV_ITEMS.filter((n) => n.group === 'content').map((n) => {
              const active = isNavActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    'relative my-0.5 flex items-center gap-2.5 rounded-btn-sm px-3 py-2 text-body transition-colors',
                    active ? 'bg-surface-card font-medium text-ink-primary' : 'text-ink-muted hover:bg-surface-panel hover:text-ink-primary',
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-brand" aria-hidden />}
                  {n.icon}
                  {n.label}
                </Link>
              );
            })}
            <p className="px-2 pb-1.5 pt-5 text-caption text-ink-faint">数据</p>
            {NAV_ITEMS.filter((n) => n.group === 'data').map((n) => {
              const active = isNavActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    'relative my-0.5 flex items-center gap-2.5 rounded-btn-sm px-3 py-2 text-body transition-colors',
                    active ? 'bg-surface-card font-medium text-ink-primary' : 'text-ink-muted hover:bg-surface-panel hover:text-ink-primary',
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-brand" aria-hidden />}
                  {n.icon}
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="mx-3 mb-4 flex items-center gap-3 rounded-card border border-line bg-surface-card p-3 text-left hover:border-line-strong"
          >
            <Avatar src={user?.avatarUrl} name={user?.displayName || '作者'} size={32} />
            <span className="min-w-0">
              <span className="block truncate text-body font-medium text-ink-primary">{user?.displayName || '加载中…'}</span>
              <span className="block truncate text-caption text-ink-muted">{user?.title || '作者'}</span>
            </span>
          </button>
        </aside>

        {/* 平板图标窄栏（768–1279） */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col items-center border-r border-line bg-surface-base sm:flex lg:hidden">
          <div className="flex h-16 w-full items-center justify-center">
            <Logo href="/admin" compact />
          </div>
          <nav className="flex flex-1 flex-col items-center gap-1 overflow-y-auto py-2" aria-label="后台导航">
            {NAV_ITEMS.map((n) => {
              const active = isNavActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  title={n.label}
                  className={cn(
                    'flex w-[52px] flex-col items-center gap-1 rounded-btn-sm py-2 text-micro transition-colors',
                    active ? 'bg-brand text-white' : 'text-ink-muted hover:bg-surface-panel hover:text-ink-primary',
                  )}
                >
                  {n.icon}
                  <span>{n.short}</span>
                </Link>
              );
            })}
          </nav>
          <button type="button" onClick={() => setProfileOpen(true)} aria-label="账户菜单" className="mb-4 rounded-full">
            <Avatar src={user?.avatarUrl} name={user?.displayName || '作者'} size={32} />
          </button>
        </aside>

        {/* 手机顶部栏 */}
        <header className="sticky top-0 z-30 border-b border-line bg-surface-base/95 backdrop-blur sm:hidden">
          {isOverview ? (
            <div className="flex h-14 items-center justify-between px-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-brand text-[15px] font-bold text-white">S</span>
                <span className="text-body font-medium text-ink-primary">工作台</span>
              </div>
              <button type="button" onClick={() => setProfileOpen(true)} aria-label="账户菜单">
                <Avatar src={user?.avatarUrl} name={user?.displayName || '作者'} size={28} />
              </button>
            </div>
          ) : (
            <div className="flex h-14 items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setMobileNavOpen(true)} aria-label="打开导航菜单" className="rounded-btn-sm p-1 text-ink-muted">
                  <Menu className="h-5 w-5" />
                </button>
                <span className="text-body font-medium text-ink-primary">
                  {pathname === '/admin/posts' ? '文章管理' : NAV_ITEMS.find((n) => pathname.startsWith(n.href) && n.href !== '/admin')?.label || '后台'}
                </span>
              </div>
              {pathname === '/admin/posts' && (
                <Link href="/admin/posts/new" className="inline-flex h-8 items-center rounded-btn-sm bg-brand px-3 text-body-sm font-medium text-white">
                  新建
                </Link>
              )}
            </div>
          )}
        </header>

        {/* 内容区 */}
        <div className="pb-20 sm:pb-0 sm:pl-[76px] lg:pl-[224px]">
          <div className={cn('mx-auto w-full max-w-[1200px] px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8')}>{children}</div>
        </div>

        {/* 手机底部 Tab 栏 */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface-elevated pb-[env(safe-area-inset-bottom)] sm:hidden"
          aria-label="底部导航"
        >
          <Link href="/admin" className={cn('flex flex-col items-center gap-1 py-2.5 text-caption', isOverview ? 'text-brand' : 'text-ink-muted')}>
            <LayoutDashboard className="h-[18px] w-[18px]" />
            工作台
          </Link>
          <Link href="/admin/posts" className={cn('flex flex-col items-center gap-1 py-2.5 text-caption', pathname.startsWith('/admin/posts') && !isEditor ? 'text-brand' : 'text-ink-muted')}>
            <FileText className="h-[18px] w-[18px]" />
            文章
          </Link>
          <Link href="/admin/posts/new" className="flex flex-col items-center gap-1 py-2.5 text-caption text-ink-muted">
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-md bg-brand text-white">
              <PenSquare className="h-3 w-3" />
            </span>
            新建
          </Link>
          <button type="button" onClick={() => setProfileOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-caption text-ink-muted">
            <UserIcon className="h-[18px] w-[18px]" />
            我的
          </button>
        </nav>

        {/* 手机导航抽屉 */}
        <Drawer open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} side="left" title="StackNote 后台">
          <nav className="p-3" aria-label="后台导航">
            {NAV_ITEMS.map((n) => {
              const active = isNavActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={cn('flex items-center gap-2.5 rounded-btn-sm px-3 py-2.5 text-body', active ? 'bg-surface-card font-medium text-ink-primary' : 'text-ink-muted hover:bg-surface-panel')}
                >
                  {n.icon}
                  {n.label}
                </Link>
              );
            })}
          </nav>
        </Drawer>

        {/* 「我的」底部弹层 / 用户菜单 */}
        <Drawer open={profileOpen} onClose={() => setProfileOpen(false)} side="bottom" title="我的账户">
          <div className="px-4 pb-5 pt-2">
            <div className="flex items-center gap-3 py-2">
              <Avatar src={user?.avatarUrl} name={user?.displayName || '作者'} size={44} />
              <div className="min-w-0">
                <p className="text-lead font-semibold text-ink-primary">{user?.displayName || '作者'}</p>
                <p className="truncate text-caption text-ink-muted">
                  {user?.title || '作者'}
                  {user?.email ? ` · ${user.email}` : ''}
                </p>
              </div>
            </div>
            <div className="mt-3 divide-y divide-line rounded-card border border-line">
              <Link href="/admin/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-3 text-body text-ink-secondary hover:bg-surface-panel">
                <Settings className="h-4 w-4 text-ink-muted" /> 设置
              </Link>
              <Link href="/admin/analytics" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-3 text-body text-ink-secondary hover:bg-surface-panel">
                <BarChart3 className="h-4 w-4 text-ink-muted" /> 数据统计
              </Link>
              <Link href="/admin/drafts" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 px-4 py-3 text-body text-ink-secondary hover:bg-surface-panel">
                <FolderOpen className="h-4 w-4 text-ink-muted" /> 草稿箱
              </Link>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-btn border border-line bg-surface-panel px-4 py-2.5 text-body text-status-danger hover:border-status-danger/40"
            >
              <LogOut className="h-4 w-4" /> 退出登录
            </button>
          </div>
        </Drawer>
      </div>
    </AdminUserContext.Provider>
  );
}
