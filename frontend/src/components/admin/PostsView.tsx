'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Download, MoreHorizontal, Plus, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Pagination, Select, Skeleton, cn, statusBadgeVariant } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import {
  deletePost,
  exportPosts,
  getAdminPosts,
  getPostStats,
  getTopics,
  unpublishPost,
  withdrawPost,
} from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/client';
import { ADMIN_PAGE_SIZE, STATUS_LABEL } from '@/lib/constants';
import { formatDate, formatK } from '@/lib/format';
import type { AdminPostListItem, PageResult, PostStats, TopicDto } from '@/types';

export function PostsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const page = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const status = searchParams.get('status') || 'ALL';
  const categoryId = searchParams.get('categoryId') || '';
  const keywordParam = searchParams.get('keyword') || '';

  const [stats, setStats] = useState<PostStats | null>(null);
  const [topics, setTopics] = useState<TopicDto[]>([]);
  const [data, setData] = useState<PageResult<AdminPostListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState('');
  const [kw, setKw] = useState(keywordParam);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminPostListItem | null>(null);
  const [acting, setActing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const firstKw = useRef(true);

  const query = useMemo(
    () => ({ page, size: ADMIN_PAGE_SIZE, status, categoryId: categoryId || undefined, keyword: keywordParam || undefined }),
    [page, status, categoryId, keywordParam],
  );

  const buildHref = useCallback(
    (patch: Record<string, string | number | undefined>) => {
      const qs = new URLSearchParams();
      const merged: Record<string, string | number | undefined> = {
        page,
        status: status === 'ALL' ? undefined : status,
        categoryId: categoryId || undefined,
        keyword: keywordParam || undefined,
        ...patch,
      };
      Object.entries(merged).forEach(([k, v]) => {
        if (v !== undefined && v !== '' && v !== 'ALL' && !(k === 'page' && Number(v) <= 1)) qs.set(k, String(v));
      });
      const s = qs.toString();
      return s ? `${pathname}?${s}` : pathname;
    },
    [page, status, categoryId, keywordParam, pathname],
  );

  const loadList = useCallback(async () => {
    setListLoading(true);
    setError('');
    try {
      const res = await getAdminPosts(query);
      setData(res);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败，请稍后重试');
    } finally {
      setListLoading(false);
    }
  }, [query]);

  const loadSummary = useCallback(async () => {
    try {
      const [s, t] = await Promise.all([getPostStats(), getTopics()]);
      setStats(s);
      setTopics(t.items);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    void loadSummary().finally(() => setLoading(false));
  }, [loadSummary]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    setKw(keywordParam);
  }, [keywordParam]);

  // 关键词防抖同步到 URL
  useEffect(() => {
    if (firstKw.current) {
      firstKw.current = false;
      return;
    }
    const t = setTimeout(() => {
      if (kw.trim() !== keywordParam) {
        router.replace(buildHref({ keyword: kw.trim() || undefined, page: 1 }));
      }
    }, 300);
    return () => clearTimeout(t);
  }, [kw, keywordParam, router, buildHref]);

  function go(patch: Record<string, string | number | undefined>) {
    router.replace(buildHref(patch));
  }

  function clearFilters() {
    setKw('');
    router.replace(pathname);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const { blob, filename } = await exportPosts({ status, categoryId: categoryId || undefined, keyword: keywordParam || undefined });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('导出成功', 'success');
    } catch (e) {
      toast(e instanceof ApiError ? e.message : '导出失败，请稍后重试', 'error');
    } finally {
      setExporting(false);
    }
  }

  async function runAction(item: AdminPostListItem, action: 'withdraw' | 'unpublish') {
    setActing(true);
    setOpenMenuId(null);
    try {
      if (action === 'withdraw') {
        await withdrawPost(item.id);
        toast('已撤回审核，文章回到草稿', 'success');
      } else {
        await unpublishPost(item.id);
        toast('已撤回发布，文章回到草稿', 'success');
      }
      await Promise.all([loadList(), loadSummary()]);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : '操作失败，请稍后重试', 'error');
    } finally {
      setActing(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setActing(true);
    try {
      await deletePost(confirmDelete.id);
      toast('文章已删除', 'success');
      setConfirmDelete(null);
      await Promise.all([loadList(), loadSummary()]);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : '删除失败，请稍后重试', 'error');
    } finally {
      setActing(false);
    }
  }

  function RowMenu({ item }: { item: AdminPostListItem }) {
    const open = openMenuId === item.id;
    const canView = item.displayStatus === 'PUBLISHED' && item.visibility === 'PUBLIC' && item.slug;
    return (
      <div className="relative inline-block text-left">
        <button
          type="button"
          aria-label="更多操作"
          aria-expanded={open}
          onClick={() => setOpenMenuId(open ? null : item.id)}
          className={cn('inline-flex items-center gap-1 rounded-btn-sm px-2 py-1 text-body-sm text-ink-muted hover:bg-surface-panel hover:text-ink-primary', open && 'bg-surface-panel text-ink-primary')}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span className="hidden lg:inline">更多</span>
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpenMenuId(null)} />
            <div className="absolute right-0 top-full z-50 mt-1 w-40 rounded-card border border-line bg-surface-elevated p-1.5 shadow-pop">
              {canView && (
                <Link
                  href={`/posts/${item.slug}`}
                  target="_blank"
                  onClick={() => setOpenMenuId(null)}
                  className="block rounded-btn-sm px-3 py-2 text-body-sm text-ink-secondary hover:bg-surface-panel"
                >
                  查看公开页
                </Link>
              )}
              {item.displayStatus === 'REVIEWING' && (
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => void runAction(item, 'withdraw')}
                  className="block w-full rounded-btn-sm px-3 py-2 text-left text-body-sm text-ink-secondary hover:bg-surface-panel"
                >
                  撤回审核
                </button>
              )}
              {(item.displayStatus === 'PUBLISHED' || item.displayStatus === 'SCHEDULED') && (
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => void runAction(item, 'unpublish')}
                  className="block w-full rounded-btn-sm px-3 py-2 text-left text-body-sm text-ink-secondary hover:bg-surface-panel"
                >
                  撤回发布
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setConfirmDelete(item);
                }}
                className="block w-full rounded-btn-sm px-3 py-2 text-left text-body-sm text-status-danger hover:bg-surface-panel"
              >
                删除
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  const statCards = [
    { label: '全部文章', value: stats?.total ?? 0, sub: stats ? `较上月 +${stats.totalChangeFromLastMonth}` : '', highlight: true },
    { label: '已发布', value: stats?.published ?? 0, sub: stats ? `占比 ${stats.publishedPercent}%` : '', highlight: false },
    { label: '草稿', value: stats?.draft ?? 0, sub: '待续写', highlight: false },
    { label: '审核中', value: stats?.reviewing ?? 0, sub: '待处理', highlight: true },
  ];

  return (
    <div className="space-y-5">
      {/* 页头 */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="hidden text-h-3xl font-bold text-ink-primary sm:block">文章管理</h1>
          {stats && (
            <p className="text-caption text-ink-muted sm:mt-1.5">
              共 {stats.total} 篇文章 · {stats.published} 已发布 · {stats.draft} 草稿 · {stats.reviewing} 审核中
            </p>
          )}
        </div>
        <Link
          href="/admin/posts/new"
          className="hidden h-10 shrink-0 items-center gap-1.5 rounded-btn bg-brand px-4 text-body font-medium text-white hover:bg-brand-hover sm:inline-flex"
        >
          <Plus className="h-4 w-4" /> 新建文章
        </Link>
      </div>

      {/* 统计卡 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {loading
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-card" />)
          : statCards.map((c) => (
              <Card key={c.label} className="p-4">
                <p className="text-caption text-ink-muted">{c.label}</p>
                <p className="mt-2 font-display text-[28px] font-bold leading-none text-ink-primary">{c.value}</p>
                {c.sub && <p className={'mt-3 text-caption ' + (c.highlight ? 'text-status-reviewing' : 'text-ink-muted')}>{c.sub}</p>}
              </Card>
            ))}
      </div>

      {/* 筛选栏 */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="sm:w-[260px]">
            <Input
              prefixIcon={<Search className="h-4 w-4" />}
              placeholder="搜索文章标题、标签…"
              aria-label="搜索文章标题、标签"
              value={kw}
              onChange={(e) => setKw(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <div className="sm:w-[140px]">
              <Select aria-label="状态筛选" value={status} onChange={(e) => go({ status: e.target.value, page: 1 })}>
                <option value="ALL">全部状态</option>
                <option value="PUBLISHED">已发布</option>
                <option value="REVIEWING">审核中</option>
                <option value="DRAFT">草稿</option>
                <option value="SCHEDULED">定时发布</option>
              </Select>
            </div>
            <div className="sm:w-[150px]">
              <Select aria-label="分类筛选" value={categoryId} onChange={(e) => go({ categoryId: e.target.value, page: 1 })}>
                <option value="">全部分类</option>
                {topics.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="sm:ml-auto">
            <Button variant="secondary" loading={exporting} onClick={() => void handleExport()} className="w-full sm:w-auto">
              <Download className="h-4 w-4" /> 导出
            </Button>
          </div>
        </div>
      </div>

      {/* 列表 */}
      {error ? (
        <Card className="flex flex-col items-center px-6 py-12 text-center">
          <p className="text-body text-ink-secondary">{error}</p>
          <Button className="mt-4" onClick={() => void loadList()}>
            重试
          </Button>
        </Card>
      ) : loading || (listLoading && !data) ? (
        <Card className="space-y-3 p-5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </Card>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title={keywordParam || status !== 'ALL' || categoryId ? '没有找到匹配的文章' : '还没有文章'}
          description={keywordParam || status !== 'ALL' || categoryId ? '试试调整筛选条件或清空关键词。' : '点击“新建文章”开始写作吧。'}
          actions={
            keywordParam || status !== 'ALL' || categoryId ? (
              <Button variant="secondary" onClick={clearFilters}>
                清除筛选
              </Button>
            ) : (
              <Link href="/admin/posts/new" className="inline-flex h-10 items-center rounded-btn bg-brand px-4 text-body font-medium text-white">
                新建文章
              </Link>
            )
          }
        />
      ) : (
        <div className={cn('transition-opacity', listLoading && 'opacity-60')}>
          {/* 桌面 / 平板表格 */}
          <Card className="hidden overflow-visible sm:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead>
                  <tr className="border-b border-line text-caption text-ink-muted">
                    <th className="px-5 py-3 font-normal">标题</th>
                    <th className="px-4 py-3 font-normal">分类</th>
                    <th className="px-4 py-3 font-normal">状态</th>
                    <th className="hidden px-4 py-3 font-normal lg:table-cell">阅读量</th>
                    <th className="px-4 py-3 font-normal">更新时间</th>
                    <th className="px-5 py-3 text-right font-normal">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((it) => (
                    <tr key={it.id} className="border-b border-line/70 last:border-b-0 hover:bg-surface-panel/40">
                      <td className="max-w-[300px] px-5 py-3.5">
                        <Link href={`/admin/posts/${it.id}/edit`} className="line-clamp-2 font-medium text-ink-primary hover:text-white">
                          {it.title || '（无标题草稿）'}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-ink-muted">{it.category?.name || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Badge variant={statusBadgeVariant(it.displayStatus)}>{STATUS_LABEL[it.displayStatus]}</Badge>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3.5 text-ink-muted lg:table-cell">
                        {it.displayStatus === 'DRAFT' || it.viewCount === 0 ? '—' : formatK(it.viewCount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-caption text-ink-muted">{formatDate(it.updatedAt)}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <Link href={`/admin/posts/${it.id}/edit`} className="text-body-sm text-accent hover:underline">
                          编辑
                        </Link>
                        <RowMenu item={it} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 手机卡片列表（无阅读量） */}
          <div className="space-y-3 sm:hidden">
            {data.items.map((it) => (
              <Card key={it.id} className="p-4">
                <Link href={`/admin/posts/${it.id}/edit`} className="line-clamp-2 text-body font-medium text-ink-primary">
                  {it.title || '（无标题草稿）'}
                </Link>
                <div className="mt-3 flex items-center gap-2 text-caption text-ink-muted">
                  <span>{it.category?.name || '—'}</span>
                  <Badge variant={statusBadgeVariant(it.displayStatus)}>{STATUS_LABEL[it.displayStatus]}</Badge>
                  <span className="font-mono">{formatDate(it.updatedAt)}</span>
                  <span className="ml-auto flex items-center gap-1">
                    <Link href={`/admin/posts/${it.id}/edit`} className="px-1.5 py-1 text-accent">
                      编辑
                    </Link>
                    <RowMenu item={it} />
                  </span>
                </div>
              </Card>
            ))}
          </div>

          {/* 分页 */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-caption text-ink-muted">
              显示 {data.total === 0 ? 0 : (data.page - 1) * data.size + 1}-{Math.min(data.page * data.size, data.total)} / 共 {data.total} 篇
            </p>
            <div className="hidden lg:block">
              <Pagination page={data.page} totalPages={data.totalPages} variant="full" onChange={(p) => go({ page: p })} />
            </div>
            <div className="hidden sm:block lg:hidden">
              <Pagination page={data.page} totalPages={data.totalPages} variant="compact" onChange={(p) => go({ page: p })} />
            </div>
            <div className="sm:hidden">
              <Pagination page={data.page} totalPages={data.totalPages} variant="compact" onChange={(p) => go({ page: p })} />
            </div>
          </div>
        </div>
      )}

      {/* 删除确认 */}
      <Modal
        open={!!confirmDelete}
        onClose={() => !acting && setConfirmDelete(null)}
        title="删除文章"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(null)} disabled={acting}>
              取消
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} loading={acting}>
              确认删除
            </Button>
          </>
        }
      >
        <p className="text-body text-ink-secondary">
          确认删除《{confirmDelete?.title || '无标题草稿'}》？删除后不可恢复。
        </p>
      </Modal>
    </div>
  );
}
