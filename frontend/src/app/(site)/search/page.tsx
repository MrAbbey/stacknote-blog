import Link from 'next/link';
import type { Metadata } from 'next';
import { serverApi } from '@/lib/api/server';
import type { HotSearchItem, SearchResponse } from '@/types';
import { Breadcrumb, Card, EmptyState, TagChip } from '@/components/ui';
import { PostCard } from '@/components/post/PostCard';
import { PaginationLinks } from '@/components/ui/PaginationLinks';
import { SearchBar } from '@/components/search/SearchBar';
import { SubscribeForm } from '@/components/common/SubscribeForm';
import { formatK } from '@/lib/format';
import { SEARCH_PAGE_SIZE } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '搜索结果',
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || '').trim();
  const page = Math.max(1, Number(sp.page || '1') || 1);

  let data: SearchResponse | null = null;
  let hot: HotSearchItem[] = [];
  if (q) {
    data = await serverApi<SearchResponse>(
      `/api/public/search?q=${encodeURIComponent(q)}&page=${page}&size=${SEARCH_PAGE_SIZE}`,
    );
    hot = data.hotSearches || [];
  } else {
    try {
      const res = await serverApi<{ items: HotSearchItem[] }>('/api/public/search/hot?limit=5');
      hot = res.items;
    } catch {
      hot = [];
    }
  }

  const total = data?.total ?? 0;
  const isEmpty = !data || total === 0;
  const related = data?.relatedSearches ?? [];
  const hotKeywords = hot.map((h) => h.keyword);
  const fallbackRelated = q ? related : hotKeywords;

  return (
    <main id="main-content" className="mx-auto max-w-container px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '搜索结果' }]} />
      <h1 className="mt-5 text-h-3xl font-bold text-ink-primary">搜索结果</h1>

      <div className="mt-5 max-w-2xl">
        <SearchBar initialKeyword={q} />
      </div>

      {data && !isEmpty && (
        <p className="mt-4 text-caption text-ink-muted">
          找到 {total} 条与「{data.keyword}」相关的结果 · 用时 {(data.tookMs / 1000).toFixed(2)} 秒
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,1fr)_240px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {isEmpty ? (
            <>
              <EmptyState
                title={q ? `未找到与「${q}」相关的内容` : '输入关键词，搜索 StackNote 的文章与标签'}
                description={
                  q
                    ? '换个关键词试试，或订阅每周精选，让好文章主动找到你。'
                    : '试试从热门搜索或相关搜索开始。'
                }
              />
              {fallbackRelated.length > 0 && (
                <div className="mt-6">
                  <p className="text-caption font-medium text-ink-muted">{q ? '相关搜索' : '热门搜索'}</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {fallbackRelated.map((kw) => (
                      <TagChip key={kw} href={`/search?q=${encodeURIComponent(kw)}`}>
                        {kw}
                      </TagChip>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-4">
                {data!.items.map((p) => (
                  <PostCard key={p.id} post={p} highlight={data!.keyword} />
                ))}
              </div>
              <PaginationLinks
                page={data!.page}
                totalPages={data!.totalPages}
                hrefFor={(p) => {
                  const qs = new URLSearchParams({ q: data!.keyword });
                  if (p > 1) qs.set('page', String(p));
                  return `/search?${qs.toString()}`;
                }}
              />
              {related.length > 0 && (
                <div className="mt-8">
                  <p className="text-caption font-medium text-ink-muted">相关搜索</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {related.map((kw) => (
                      <TagChip key={kw} href={`/search?q=${encodeURIComponent(kw)}`}>
                        {kw}
                      </TagChip>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <aside className="flex flex-col gap-4 sm:sticky sm:top-24 sm:self-start">
          <Card className="p-5">
            <p className="text-body font-semibold text-ink-primary">热门搜索</p>
            <ol className="mt-3 space-y-2.5">
              {hot.map((h, i) => (
                <li key={h.keyword}>
                  <Link href={`/search?q=${encodeURIComponent(h.keyword)}`} className="group flex items-center gap-3 text-body-sm">
                    <span className={'font-mono text-caption ' + (i < 3 ? 'text-brand' : 'text-ink-faint')}>{String(i + 1).padStart(2, '0')}</span>
                    <span className="flex-1 truncate text-ink-secondary group-hover:text-ink-primary">{h.keyword}</span>
                    <span className="text-caption text-ink-faint">{formatK(h.count)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-5">
            <p className="text-body font-semibold text-ink-primary">没找到想要的？</p>
            <p className="mt-1.5 text-body-sm leading-relaxed text-ink-muted">换个关键词试试，或订阅每周精选，让好文章主动找到你。</p>
            <SubscribeForm variant="weekly" buttonLabel="订阅每周精选" className="mt-4" />
          </Card>
        </aside>
      </div>
    </main>
  );
}
