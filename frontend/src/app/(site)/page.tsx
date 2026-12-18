import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverApi } from '@/lib/api/server';
import { ApiError } from '@/lib/api/client';
import type { HomeResponse, PageResult, PostCard, TopicDto } from '@/types';
import { Avatar, Badge, Card, TagChip, EmptyState } from '@/components/ui';
import { CoverImage } from '@/components/ui/CoverImage';
import { PostCard as PostCardComp } from '@/components/post/PostCard';
import { PaginationLinks } from '@/components/ui/PaginationLinks';
import { SubscribeForm } from '@/components/common/SubscribeForm';
import { PlaceholderButton } from '@/components/common/PlaceholderButton';
import { formatDate, formatInt } from '@/lib/format';
import { HOME_PAGE_SIZE } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const topicSlug = sp.topic || '';
  const requestedPage = Math.max(1, Number(sp.page || '1') || 1);

  const [home, topicsResp] = await Promise.all([
    serverApi<HomeResponse>(`/api/public/home?page=1&size=${HOME_PAGE_SIZE}`),
    serverApi<{ items: TopicDto[] }>('/api/public/topics'),
  ]);

  let latest: PageResult<PostCard> = home.latest;
  try {
    if (topicSlug) {
      latest = await serverApi<PageResult<PostCard>>(
        `/api/public/posts?topicSlug=${encodeURIComponent(topicSlug)}&page=${requestedPage}&size=${HOME_PAGE_SIZE}`,
      );
    } else if (requestedPage > 1) {
      const h = await serverApi<HomeResponse>(`/api/public/home?page=${requestedPage}&size=${HOME_PAGE_SIZE}`);
      latest = h.latest;
    }
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const chipTopics = topicsResp.items.slice(0, 3);
  const featured = home.featuredPost;

  const hrefFor = (p: number) => {
    const qs = new URLSearchParams();
    if (topicSlug) qs.set('topic', topicSlug);
    if (p > 1) qs.set('page', String(p));
    const s = qs.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <main id="main-content" className="mx-auto max-w-container px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      {/* 精选大卡 */}
      {featured && (
        <section aria-label="本周精选" className="overflow-hidden rounded-card-lg border border-line bg-surface-card">
          <Link href={`/posts/${featured.slug}`} className="grid lg:grid-cols-[1.1fr_0.9fr]">
            <div className="order-1 flex flex-col justify-center p-5 sm:order-2 sm:p-7 lg:order-1 lg:p-10">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">本周精选</Badge>
                <span className="text-caption text-accent">{featured.category.name}</span>
              </div>
              <h1 className="mt-4 text-h-3xl font-bold leading-tight text-ink-primary lg:text-display">{featured.title}</h1>
              <p className="mt-4 line-clamp-2 text-body-lg leading-relaxed text-ink-muted">{featured.summary}</p>
              <div className="mt-6 flex items-center gap-2 text-caption text-ink-muted">
                <Avatar src={featured.author.avatarUrl} name={featured.author.displayName} size={22} />
                <span className="text-ink-secondary">{featured.author.displayName}</span>
                <span className="text-ink-faint">·</span>
                <span>{formatDate(featured.publishedAt)}</span>
                <span className="text-ink-faint">·</span>
                <span>{featured.readingTimeMinutes} 分钟阅读</span>
              </div>
            </div>
            <div className="order-2 h-44 sm:order-1 sm:h-auto sm:min-h-[220px] lg:order-2">
              <CoverImage src={featured.coverImageUrl} variant={featured.coverVariant} alt={featured.title} className="h-full w-full" />
            </div>
          </Link>
        </section>
      )}

      {/* 最新文章 */}
      <section className="mt-10 lg:mt-14" aria-label="最新文章">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-h-xl font-bold text-ink-primary">最新文章</h2>
            <p className="mt-1 text-caption text-ink-muted">
              共 {formatInt(home.stats.postCount)} 篇 · {home.stats.updateFrequency}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TagChip href="/" active={!topicSlug}>
              全部
            </TagChip>
            {chipTopics.map((t) => (
              <TagChip key={t.slug} href={`/?topic=${encodeURIComponent(t.slug)}`} active={topicSlug === t.slug}>
                {t.name}
              </TagChip>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,1fr)_240px] xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            {latest.items.length === 0 ? (
              <EmptyState title="暂无文章" description="这个专题还在整理中，先看看其他内容吧。" />
            ) : (
              <div className="space-y-4">
                {latest.items.map((p) => (
                  <PostCardComp key={p.id} post={p} />
                ))}
              </div>
            )}
            <PaginationLinks page={latest.page} totalPages={latest.totalPages} hrefFor={hrefFor} />
          </div>

          <aside className="flex flex-col gap-4 sm:sticky sm:top-24 sm:self-start">
            {/* 作者卡片 */}
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <Avatar src={home.author.avatarUrl} name={home.author.displayName} size={44} />
                <div className="min-w-0">
                  <p className="text-lead font-semibold text-ink-primary">{home.author.displayName}</p>
                  <p className="mt-0.5 truncate text-caption text-ink-muted">{home.author.title || '作者'}</p>
                </div>
              </div>
              {home.author.bio && <p className="mt-3 text-body-sm leading-relaxed text-ink-muted">{home.author.bio}</p>}
              <PlaceholderButton variant="secondary" fullWidth className="mt-4">
                关注作者
              </PlaceholderButton>
            </Card>

            {/* 热门标签 */}
            {home.hotTags.length > 0 && (
              <Card className="p-5">
                <p className="text-body font-semibold text-ink-primary">热门标签</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {home.hotTags.map((t) => (
                    <TagChip key={t.name} href={`/search?q=${encodeURIComponent(t.name)}`}>
                      #{t.name} <span className="text-ink-faint">{t.postCount ?? 0}</span>
                    </TagChip>
                  ))}
                </div>
              </Card>
            )}

            {/* 订阅更新 */}
            <Card className="p-5" id="subscribe">
              <p className="text-body font-semibold text-ink-primary">订阅更新</p>
              <p className="mt-1.5 text-body-sm text-ink-muted">每周一封邮件，只发长文，不发广告。</p>
              <SubscribeForm variant="update" className="mt-4" />
            </Card>
          </aside>
        </div>
      </section>
    </main>
  );
}
