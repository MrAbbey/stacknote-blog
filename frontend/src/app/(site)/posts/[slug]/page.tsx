import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { serverApi } from '@/lib/api/server';
import { ApiError } from '@/lib/api/client';
import type { PostDetail } from '@/types';
import { Avatar, Breadcrumb, Card, TagChip } from '@/components/ui';
import { CoverImage } from '@/components/ui/CoverImage';
import { MarkdownContent } from '@/components/post-detail/MarkdownContent';
import { TocSidebar, TocBar, ShareCard } from '@/components/post-detail/Toc';
import { PostCard } from '@/components/post/PostCard';
import { PlaceholderButton } from '@/components/common/PlaceholderButton';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

async function getPost(slug: string): Promise<PostDetail | null> {
  try {
    return await serverApi<PostDetail>(`/api/public/posts/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = await getPost(decodeURIComponent(slug));
    if (!post) return { title: '文章不存在' };
    const title = post.seo.title || post.title;
    const description = post.seo.description || post.summary;
    return {
      title,
      description,
      alternates: { canonical: `/posts/${post.slug}` },
      openGraph: {
        title,
        description,
        type: 'article',
        publishedTime: post.publishedAt,
        authors: [post.author.displayName],
        images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
      },
    };
  } catch {
    return { title: '文章详情' };
  }
}

export default async function PostDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(decodeURIComponent(slug));
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.summary,
    datePublished: post.publishedAt,
    author: { '@type': 'Person', name: post.author.displayName },
    publisher: { '@type': 'Organization', name: 'StackNote' },
    image: post.coverImageUrl || undefined,
  };

  return (
    <main id="main-content" className="mx-auto max-w-container px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumb
        items={[
          { label: '首页', href: '/' },
          { label: post.category.name, href: `/topics/${post.category.slug}` },
          { label: '正文' },
        ]}
      />

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="mx-auto min-w-0 w-full max-w-[760px]">
          {/* 文章头 */}
          <header>
            <div className="flex flex-wrap items-center gap-2 text-caption">
              <span className="text-accent">{post.category.name}</span>
              {post.subCategory && (
                <>
                  <span className="text-ink-faint">·</span>
                  <span className="text-ink-muted">{post.subCategory.name}</span>
                </>
              )}
              <span className="text-ink-faint">·</span>
              <span className="text-ink-muted">{post.readingTimeMinutes} 分钟阅读</span>
            </div>
            <h1 className="mt-3 break-words text-h-3xl font-bold leading-tight text-ink-primary [overflow-wrap:anywhere] lg:text-display">{post.title}</h1>
            {post.summary && <p className="mt-4 break-words text-lead leading-relaxed text-ink-muted [overflow-wrap:anywhere]">{post.summary}</p>}
            <div className="mt-5 flex items-center gap-2.5 text-caption text-ink-muted">
              <Avatar src={post.author.avatarUrl} name={post.author.displayName} size={28} />
              <span className="text-ink-secondary">{post.author.displayName}</span>
              <span className="text-ink-faint">·</span>
              <span>{formatDate(post.publishedAt)}</span>
              <span className="text-ink-faint">·</span>
              <span>{post.readingTimeMinutes} 分钟阅读</span>
            </div>
          </header>

          {/* 手机目录入口 */}
          <div className="mt-5 sm:hidden">
            <TocBar items={post.toc} variant="mobile" />
          </div>

          <CoverImage
            src={post.coverImageUrl}
            variant={post.coverVariant}
            alt={post.title}
            className="mt-6 aspect-[16/7] w-full rounded-card-lg border border-line"
          />

          <MarkdownContent content={post.contentMd} className="mt-8" />

          {/* 标签 */}
          {post.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <TagChip key={t.id || t.name} href={`/search?q=${encodeURIComponent(t.name)}`}>
                  #{t.name}
                </TagChip>
              ))}
            </div>
          )}

          {/* 作者关注卡 */}
          <Card className="mt-8 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-start gap-3">
              <Avatar src={post.author.avatarUrl} name={post.author.displayName} size={44} />
              <div className="min-w-0">
                <p className="text-lead font-semibold text-ink-primary">{post.author.displayName}</p>
                <p className="mt-0.5 text-caption text-ink-muted">{post.author.title || '作者'}</p>
                {post.author.bio && <p className="mt-2 text-body-sm text-ink-muted">{post.author.bio}</p>}
              </div>
            </div>
            <PlaceholderButton variant="secondary" size="sm" className="self-start sm:self-center">
              关注
            </PlaceholderButton>
          </Card>

          {/* 上一篇 / 下一篇 */}
          {(post.prev || post.next) && (
            <nav className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="上一篇与下一篇">
              {post.prev ? (
                <Link href={`/posts/${post.prev.slug}`} className="group rounded-card border border-line bg-surface-card p-4 hover:border-line-strong">
                  <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
                    <ChevronLeft className="h-3.5 w-3.5" /> 上一篇
                  </span>
                  <p className="mt-1.5 line-clamp-2 text-body font-medium text-ink-primary group-hover:text-white">{post.prev.title}</p>
                </Link>
              ) : (
                <div className="hidden rounded-card border border-line/50 bg-surface-card/40 p-4 sm:block" aria-hidden />
              )}
              {post.next ? (
                <Link href={`/posts/${post.next.slug}`} className="group rounded-card border border-line bg-surface-card p-4 hover:border-line-strong sm:text-right">
                  <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
                    下一篇 <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                  <p className="mt-1.5 line-clamp-2 text-body font-medium text-ink-primary group-hover:text-white">{post.next.title}</p>
                </Link>
              ) : (
                <div className="hidden rounded-card border border-line/50 bg-surface-card/40 p-4 sm:block" aria-hidden />
              )}
            </nav>
          )}

          {/* 相关文章 */}
          {post.relatedPosts.length > 0 && (
            <section className="mt-10" aria-label="相关文章">
              <h2 className="text-h-sm font-semibold text-ink-primary">相关文章</h2>
              <div className="mt-4 grid grid-cols-1 gap-4">
                {post.relatedPosts.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            </section>
          )}
        </article>

        {/* 侧栏（平板 / 桌面） */}
        <aside className="hidden sm:block">
          <div className="sticky top-24 flex flex-col gap-4">
            <div className="lg:hidden">
              <TocBar items={post.toc} variant="bar" />
            </div>
            <div className="hidden lg:block">
              <TocSidebar items={post.toc} />
            </div>
            <div className="hidden lg:block">
              <ShareCard />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
