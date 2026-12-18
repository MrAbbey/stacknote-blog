import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { CoverImage } from '@/components/ui/CoverImage';
import { formatDate } from '@/lib/format';
import type { PostCard as PostCardType } from '@/types';

export function HighlightText({ text, keyword }: { text: string; keyword?: string }) {
  if (!keyword || !keyword.trim()) return <>{text}</>;
  const kw = keyword.trim();
  const lower = text.toLowerCase();
  const kwLower = kw.toLowerCase();
  const parts: ReactNode[] = [];
  let idx = 0;
  let key = 0;
  while (idx < text.length) {
    const pos = lower.indexOf(kwLower, idx);
    if (pos === -1) {
      parts.push(text.slice(idx));
      break;
    }
    if (pos > idx) parts.push(text.slice(idx, pos));
    parts.push(
      <mark key={key++} className="sn-mark">
        {text.slice(pos, pos + kw.length)}
      </mark>,
    );
    idx = pos + kw.length;
  }
  return <>{parts}</>;
}

export function PostCard({
  post,
  preferSubCategory = false,
  hideThumb = false,
  highlight,
  className,
}: {
  post: PostCardType;
  preferSubCategory?: boolean;
  hideThumb?: boolean;
  highlight?: string;
  className?: string;
}) {
  const catName = preferSubCategory ? post.subCategory?.name ?? post.category.name : post.category.name;
  return (
    <article className={cn('group relative rounded-card border border-line bg-surface-card p-4 transition-colors hover:border-line-strong sm:p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-caption text-ink-muted">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
            <span>{catName}</span>
            <span className="text-ink-faint">·</span>
            <span>{post.readingTimeMinutes} 分钟阅读</span>
          </div>
          <h3 className="mt-2 text-h-sm font-semibold leading-snug text-ink-primary">
            <Link href={`/posts/${post.slug}`} className="after:absolute after:inset-0 hover:text-white focus-visible:outline-none">
              <HighlightText text={post.title} keyword={highlight} />
            </Link>
          </h3>
          <p className="mt-2 line-clamp-2 text-body-sm leading-relaxed text-ink-muted">
            <HighlightText text={post.summary} keyword={highlight} />
          </p>
          <div className="mt-3 flex items-center gap-2 text-caption text-ink-muted">
            <Avatar src={post.author.avatarUrl} name={post.author.displayName} size={20} />
            <span className="text-ink-secondary">{post.author.displayName}</span>
            <span className="text-ink-faint">·</span>
            <span>{formatDate(post.publishedAt)}</span>
          </div>
        </div>
        {!hideThumb && (
          <CoverImage
            src={post.coverImageUrl}
            variant={post.coverVariant}
            alt={post.title}
            className="hidden h-[84px] w-[112px] shrink-0 rounded-btn-sm sm:block"
          />
        )}
      </div>
    </article>
  );
}

/** 移动端搜索卡片无缩略图：始终不渲染缩略图 */
export function SearchResultCard({ post, keyword }: { post: PostCardType; keyword?: string }) {
  return <PostCard post={post} hideThumb highlight={keyword} />;
}
