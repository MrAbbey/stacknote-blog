import Link from 'next/link';
import { Logo } from '@/components/ui';
import { PlaceholderButton } from '@/components/common/PlaceholderButton';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface-base">
      <div className="mx-auto max-w-container px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-body-sm leading-relaxed text-ink-muted">写给工程师的技术笔记。每周更新，只讲能落地的经验。</p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-body-sm">
            <div>
              <p className="mb-3 font-medium text-ink-primary">导航</p>
              <ul className="space-y-2 text-ink-muted">
                <li><Link href="/" className="hover:text-ink-primary">文章</Link></li>
                <li><Link href="/topics" className="hover:text-ink-primary">专题</Link></li>
                <li><Link href="/archive" className="hover:text-ink-primary">归档</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 font-medium text-ink-primary">关注</p>
              <ul className="space-y-2 text-ink-muted">
                <li><PlaceholderButton variant="ghost" className="h-auto p-0 text-body-sm font-normal text-ink-muted hover:bg-transparent hover:text-ink-primary">微信公众号</PlaceholderButton></li>
                <li><PlaceholderButton variant="ghost" className="h-auto p-0 text-body-sm font-normal text-ink-muted hover:bg-transparent hover:text-ink-primary">RSS 订阅</PlaceholderButton></li>
                <li><PlaceholderButton variant="ghost" className="h-auto p-0 text-body-sm font-normal text-ink-muted hover:bg-transparent hover:text-ink-primary">联系我们</PlaceholderButton></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 text-caption text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 StackNote. 由设计系统驱动构建。</p>
          <p className="flex items-center gap-3">
            <Link href="/privacy" className="hover:text-ink-muted">隐私政策</Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-ink-muted">服务条款</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
