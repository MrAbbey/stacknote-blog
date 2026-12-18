import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

function pageList(page: number, totalPages: number): (number | '…')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < totalPages - 1) out.push('…');
  out.push(totalPages);
  return out;
}

/** 服务端页面用分页链接：桌面/平板完整分页（平板紧凑），手机上一页/下一页 */
export function PaginationLinks({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (p: number) => string;
}) {
  const total = Math.max(1, totalPages);
  if (total <= 1) return null;
  const items = pageList(page, total);
  const linkCls = 'inline-flex h-8 items-center justify-center rounded-btn-sm px-2 text-caption transition-colors';
  return (
    <div className="mt-6">
      {/* 桌面：完整分页 */}
      <nav className="hidden items-center gap-1.5 lg:flex" aria-label="分页">
        <Link
          href={hrefFor(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn(linkCls, 'gap-1 border border-line bg-surface-card px-2.5 text-ink-muted hover:text-ink-primary', page <= 1 && 'pointer-events-none opacity-40')}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> 上一页
        </Link>
        {items.map((it, i) =>
          it === '…' ? (
            <span key={`e${i}`} className="px-1 text-caption text-ink-faint">
              …
            </span>
          ) : (
            <Link
              key={it}
              href={hrefFor(it)}
              aria-current={it === page ? 'page' : undefined}
              className={cn(linkCls, 'min-w-8', it === page ? 'bg-brand font-semibold text-white' : 'bg-surface-panel text-ink-muted hover:text-ink-primary')}
            >
              {it}
            </Link>
          ),
        )}
        <Link
          href={hrefFor(Math.min(total, page + 1))}
          aria-disabled={page >= total}
          className={cn(linkCls, 'gap-1 border border-line bg-surface-card px-2.5 text-ink-muted hover:text-ink-primary', page >= total && 'pointer-events-none opacity-40')}
        >
          下一页 <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </nav>
      {/* 平板：紧凑分页 */}
      <nav className="hidden items-center gap-1.5 sm:flex lg:hidden" aria-label="分页">
        <Link href={hrefFor(Math.max(1, page - 1))} className={cn(linkCls, 'min-w-8 bg-surface-panel text-ink-muted', page <= 1 && 'pointer-events-none opacity-40')} aria-label="上一页">
          <ChevronLeft className="h-3.5 w-3.5" />
        </Link>
        <span className={cn(linkCls, 'min-w-8 bg-brand font-semibold text-white')}>{page}</span>
        <Link href={hrefFor(Math.min(total, page + 1))} className={cn(linkCls, 'gap-1 border border-line bg-surface-card px-3 text-ink-muted', page >= total && 'pointer-events-none opacity-40')}>
          下一页 <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </nav>
      {/* 手机：上一页 / 下一页 */}
      <nav className="flex items-center gap-3 sm:hidden" aria-label="分页">
        <Link
          href={hrefFor(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn('flex h-10 flex-1 items-center justify-center gap-1 rounded-btn border border-line bg-surface-card text-body text-ink-secondary', page <= 1 && 'pointer-events-none opacity-40')}
        >
          <ChevronLeft className="h-4 w-4" /> 上一页
        </Link>
        <Link
          href={hrefFor(Math.min(total, page + 1))}
          aria-disabled={page >= total}
          className={cn('flex h-10 flex-1 items-center justify-center gap-1 rounded-btn border border-line bg-surface-card text-body text-ink-secondary', page >= total && 'pointer-events-none opacity-40')}
        >
          下一页 <ChevronRight className="h-4 w-4" />
        </Link>
      </nav>
    </div>
  );
}
