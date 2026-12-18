import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { serverApi } from '@/lib/api/server';
import { ApiError } from '@/lib/api/client';
import type { PageResult, PostCard as PostCardType, TopicDto } from '@/types';
import { Breadcrumb, Card, EmptyState, TagChip } from '@/components/ui';
import { PostCard } from '@/components/post/PostCard';
import { PaginationLinks } from '@/components/ui/PaginationLinks';
import { SubscribeForm } from '@/components/common/SubscribeForm';
import { formatDate } from '@/lib/format';
import { TOPIC_PAGE_SIZE } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function getTopic(slug: string): Promise<TopicDto | null> {
  try {
    return await serverApi<TopicDto>(`/api/public/topics/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const topic = await getTopic(decodeURIComponent(slug));
    if (!topic) return { title: '专题不存在' };
    return {
      title: topic.name,
      description: topic.description || `${topic.name} 专题文章`,
      alternates: { canonical: `/topics/${topic.slug}` },
    };
  } catch {
    return { title: '专题' };
  }
}

export default async function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const subSlug = sp.sub || '';
  const page = Math.max(1, Number(sp.page || '1') || 1);
  const decodedSlug = decodeURIComponent(slug);

  const topic = await getTopic(decodedSlug);
  if (!topic) notFound();

  let topics: TopicDto[] = [];
  try {
    const res = await serverApi<{ items: TopicDto[] }>('/api/public/topics');
    topics = res.items;
  } catch {
    topics = [];
  }

  let list: PageResult<PostCardType>;
  try {
    const qs = new URLSearchParams({ topicSlug: decodedSlug, page: String(page), size: String(TOPIC_PAGE_SIZE) });
    if (subSlug) qs.set('subCategorySlug', subSlug);
    list = await serverApi<PageResult<PostCardType>>(`/api/public/posts?${qs.toString()}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const hrefFor = (p: number) => {
    const qs = new URLSearchParams();
    if (subSlug) qs.set('sub', subSlug);
    if (p > 1) qs.set('page', String(p));
    const s = qs.toString();
    return `/topics/${topic.slug}${s ? `?${s}` : ''}`;
  };

  return (
    <main id="main-content" className="mx-auto max-w-container px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '专题' }]} />

      <section className="mt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-caption uppercase tracking-wide text-accent">TOPIC / 专题</p>
            <h1 className="mt-2 text-h-3xl font-bold text-ink-primary lg:text-display">{topic.name}</h1>
            {topic.description && <p className="mt-3 max-w-2xl text-body-lg leading-relaxed text-ink-muted">{topic.description}</p>}
            <p className="mt-3 text-caption text-ink-muted sm:hidden">
              {topic.postCount} 篇文章{topic.updatedAt ? ` · 更新于 ${formatDate(topic.updatedAt)}` : ''}
            </p>
          </div>
          <div className="hidden shrink-0 text-right text-caption text-ink-muted sm:block">
            <p className="text-body font-medium text-ink-secondary">{topic.postCount} 篇文章</p>
            {topic.updatedAt && <p className="mt-1">更新于 {formatDate(topic.updatedAt)}</p>}
          </div>
        </div>

        {/* 子分类 chips */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <TagChip href={`/topics/${topic.slug}`} active={!subSlug}>
            全部
          </TagChip>
          {topic.subCategories.map((sub) => (
            <TagChip key={sub.slug} href={`/topics/${topic.slug}?sub=${encodeURIComponent(sub.slug)}`} active={subSlug === sub.slug}>
              {sub.name}
            </TagChip>
          ))}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,1fr)_240px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {list.items.length === 0 ? (
            <EmptyState title="暂无文章" description="这个分类下还没有已发布的文章。" />
          ) : (
            <div className="space-y-4">
              {list.items.map((p) => (
                <PostCard key={p.id} post={p} preferSubCategory />
              ))}
            </div>
          )}
          <PaginationLinks page={list.page} totalPages={list.totalPages} hrefFor={hrefFor} />
        </div>

        <aside className="flex flex-col gap-4 sm:sticky sm:top-24 sm:self-start">
          {topics.length > 0 && (
            <Card className="p-5">
              <p className="text-body font-semibold text-ink-primary">全部专题</p>
              <ul className="mt-3 space-y-2.5">
                {topics.map((t) => {
                  const active = t.slug === topic.slug;
                  return (
                    <li key={t.id}>
                      <Link
                        href={`/topics/${t.slug}`}
                        className={
                          'flex items-center justify-between text-body-sm transition-colors ' +
                          (active ? 'font-medium text-ink-primary' : 'text-ink-muted hover:text-ink-primary')
                        }
                      >
                        <span className="inline-flex items-center gap-2">
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />}
                          {t.name}
                        </span>
                        <span className="text-caption text-ink-faint">{t.postCount}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card className="p-5">
            <p className="text-body font-semibold text-ink-primary">订阅「{topic.name}」</p>
            <p className="mt-1.5 text-body-sm text-ink-muted">这个专题有新文章时，第一时间发到你邮箱。</p>
            <SubscribeForm variant="topic" topicSlug={topic.slug} className="mt-4" />
          </Card>
        </aside>
      </div>
    </main>
  );
}
