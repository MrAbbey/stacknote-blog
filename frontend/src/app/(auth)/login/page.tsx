import { Suspense } from 'react';
import type { Metadata } from 'next';
import { serverApi } from '@/lib/api/server';
import type { SiteInfo } from '@/types';
import { Logo } from '@/components/ui';
import { LoginForm } from '@/components/auth/LoginForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '登录作者后台',
  robots: { index: false, follow: false },
};

const FALLBACK: SiteInfo = {
  name: 'StackNote',
  slogan: '写给工程师的技术笔记',
  description: '每周更新，只讲能落地的经验。从源码断点到发布流水线，把踩过的坑写成可复用的方法。',
  stats: { postCount: 39, topicCount: 5, categoryCount: 12, updateFrequency: '每周更新' },
};

export default async function LoginPage() {
  let site: SiteInfo = FALLBACK;
  try {
    site = await serverApi<SiteInfo>('/api/public/site', { auth: false });
  } catch {
    site = FALLBACK;
  }
  const statsLine = `${site.stats.postCount} 篇文章 · ${site.stats.categoryCount} 个专题 · ${site.stats.updateFrequency}`;

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      {/* 左侧品牌区（桌面 / 平板） */}
      <section className="relative hidden overflow-hidden border-r border-line bg-[#111419] sm:flex sm:w-[46%] lg:w-[52%] sm:flex-col sm:justify-between sm:p-10 lg:p-12">
        {/* 装饰大圆 */}
        <div className="pointer-events-none absolute right-[-22%] top-[6%] h-[280px] w-[280px] rounded-full bg-brand lg:h-[360px] lg:w-[360px]" aria-hidden />
        <div className="pointer-events-none absolute bottom-[-12%] left-[-10%] h-[200px] w-[200px] rounded-full bg-accent/90 lg:h-[260px] lg:w-[260px]" aria-hidden />
        <div className="relative z-10">
          <Logo />
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="text-h-4xl font-bold leading-tight text-ink-primary">{site.slogan}</h1>
          <p className="mt-4 text-body-lg leading-relaxed text-ink-muted">{site.description}</p>
          <p className="mt-8 text-caption text-ink-muted">{statsLine}</p>
        </div>
        <p className="relative z-10 text-caption text-ink-faint">© 2026 StackNote · 由设计系统驱动生成</p>
      </section>

      {/* 右侧 / 手机全屏 */}
      <section className="relative flex flex-1 flex-col items-center px-4 py-8 sm:justify-center sm:py-12">
        {/* 手机顶部精简 Logo + 小圆点缀 + 标语 */}
        <div className="w-full max-w-[400px] sm:hidden">
          <div className="flex items-center justify-between">
            <Logo />
            <span className="h-5 w-5 rounded-full bg-accent" aria-hidden />
          </div>
          <h1 className="mt-8 text-h-2xl font-bold text-ink-primary">{site.slogan}</h1>
          <p className="mt-3 text-body text-ink-muted">{site.description}</p>
        </div>
        <div className="mt-6 w-full max-w-[400px] sm:mt-0">
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-8 text-center text-caption text-ink-faint sm:hidden">© 2026 StackNote · 由设计系统驱动生成</p>
      </section>
    </main>
  );
}
