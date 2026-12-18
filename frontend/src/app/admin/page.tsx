'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Badge, Button, Card, Skeleton, toneToBadgeVariant } from '@/components/ui';
import { getOverview } from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/client';
import { formatActivityTime, formatInt, formatK, formatLongDate, formatSigned, greeting } from '@/lib/format';
import type { DashboardOverview } from '@/types';

const ReadTrendChart = dynamic(() => import('@/components/admin/ReadTrendChart'), {
  ssr: false,
  loading: () => <Skeleton className="h-[220px] w-full sm:h-[260px]" />,
});

const BAR_COLORS = ['#FF5A36', '#4CC9F0', '#5BB7D6', '#6E8EA3', '#39424E', '#2A323C'];

function MetricCard({ title, value, sub, subHighlight }: { title: string; value: string; sub: string; subHighlight?: boolean }) {
  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <p className="text-caption text-ink-muted">{title}</p>
      <p className="mt-2 font-display text-[28px] font-bold leading-none text-ink-primary sm:text-h-4xl">{value}</p>
      {sub && <p className={'mt-3 text-caption ' + (subHighlight ? 'text-status-reviewing' : 'text-ink-muted')}>{sub}</p>}
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [today] = useState(() => new Date());

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getOverview(30);
      setData(res);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
          <Skeleton className="h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-lead font-medium text-ink-primary">工作台数据加载失败</p>
        <p className="mt-1.5 text-body-sm text-ink-muted">{error || '请稍后重试'}</p>
        <Button className="mt-5" onClick={() => void load()}>
          重试
        </Button>
      </Card>
    );
  }

  const m = data.metrics;
  const quickLinks = [
    { title: '新建文章', sub: '开始一篇新的技术笔记', href: '/admin/posts/new' },
    { title: '查看草稿', sub: `${data.counts.draft} 篇待续写`, href: '/admin/posts?status=DRAFT' },
    { title: '内容审核', sub: `${data.counts.reviewing} 篇待处理`, href: '/admin/posts?status=REVIEWING' },
    { title: '数据统计', sub: '查看完整报表', href: '/admin/analytics' },
  ];

  return (
    <div className="min-w-0 space-y-5 lg:space-y-6">
      {/* 页头 */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-h-2xl font-bold text-ink-primary sm:text-h-4xl">
            {greeting(today.getHours())}，{data.user.displayName}
          </h1>
          <p className="mt-1.5 text-body-sm text-ink-muted sm:hidden">
            {today.getFullYear()}-{String(today.getMonth() + 1).padStart(2, '0')}-{String(today.getDate()).padStart(2, '0')} · 最近 30 天数据
          </p>
          <p className="mt-1.5 hidden text-body-sm text-ink-muted sm:block">这是 StackNote 最近 30 天的内容表现。</p>
        </div>
        <div className="hidden items-center gap-4 sm:flex">
          <span className="text-caption text-ink-muted">{formatLongDate(today)}</span>
          <Link
            href="/admin/posts/new"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-btn bg-brand px-4 text-body font-medium text-white hover:bg-brand-hover"
          >
            写新文章
          </Link>
        </div>
      </div>

      {/* 指标卡 */}
      <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0 lg:grid-cols-4 lg:gap-4">
        <MetricCard
          title="总阅读"
          value={formatK(m.totalViews.value)}
          sub={m.totalViews.changePercent !== null ? `${m.totalViews.changeLabel} ${formatSigned(m.totalViews.changePercent)}%` : ''}
          subHighlight
        />
        <MetricCard
          title="新增订阅"
          value={formatInt(m.newSubscribers.value)}
          sub={m.newSubscribers.changePercent !== null ? `${m.newSubscribers.changeLabel} ${formatSigned(m.newSubscribers.changePercent)}%` : ''}
          subHighlight
        />
        <MetricCard
          title="本月发布"
          value={formatInt(m.monthlyPublished.value)}
          sub={`完成目标 ${m.monthlyPublished.completionPercent}%`}
        />
        <MetricCard
          title="平均阅读时长"
          value={`${m.avgReadingTime.value} ${m.avgReadingTime.unit}`}
          sub={`${m.avgReadingTime.changeLabel} ${formatSigned(m.avgReadingTime.changeMinutes)}`}
        />
      </div>

      {/* 图表 + 分类分布 */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.9fr_1fr]">
        <Card className="min-w-0 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-body font-semibold text-ink-primary">阅读趋势</p>
            <span className="text-caption text-ink-muted">近 30 天</span>
          </div>
          <div className="mt-3">
            <ReadTrendChart data={data.readingTrend} />
          </div>
        </Card>

        <Card className="min-w-0 p-4 sm:p-5">
          <p className="text-body font-semibold text-ink-primary">分类分布</p>
          <div className="mt-4 space-y-4">
            {data.categoryDistribution.map((c, i) => (
              <div key={`${c.categoryId ?? 'other'}-${c.name}`}>
                <div className="flex items-center justify-between text-caption">
                  <span className="text-ink-secondary">{c.name}</span>
                  <span className="text-ink-muted">{Math.round(c.percent)}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-panel">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(2, Math.min(100, c.percent))}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 最近动态 + 快捷入口 */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.9fr_1fr]">
        <Card className="min-w-0 overflow-hidden p-4 sm:p-5">
          <p className="text-body font-semibold text-ink-primary">最近动态</p>
          <ul className="mt-2 divide-y divide-line">
            {data.recentActivities.length === 0 && <li className="py-6 text-center text-body-sm text-ink-muted">暂无动态</li>}
            {data.recentActivities.map((a) => (
              <li key={a.id} className="flex min-w-0 items-center gap-3 py-3">
                <span className="w-11 shrink-0 font-mono text-caption text-ink-faint">{formatActivityTime(a.occurredAt)}</span>
                <span className="min-w-0 flex-1 truncate text-body-sm text-ink-secondary">{a.message}</span>
                <Badge variant={toneToBadgeVariant(a.badgeTone)} className="shrink-0">
                  {a.badge}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="min-w-0 p-4 sm:p-5">
          <p className="text-body font-semibold text-ink-primary">快捷入口</p>
          <div className="mt-3 space-y-2.5">
            {quickLinks.map((q) => (
              <Link
                key={q.title}
                href={q.href}
                onClick={() => {
                  if (q.href === '/admin/analytics') return;
                }}
                className="flex items-center justify-between gap-3 rounded-btn border border-line bg-surface-panel px-3.5 py-3 transition-colors hover:border-line-strong"
              >
                <span className="min-w-0">
                  <span className="block text-body font-medium text-ink-primary">{q.title}</span>
                  <span className="mt-0.5 block text-caption text-ink-muted">{q.sub}</span>
                </span>
                <span className="shrink-0 text-caption text-accent">查看</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
