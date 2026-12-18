'use client';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-caption tracking-widest text-brand">ERROR</p>
      <h1 className="mt-3 text-h-xl font-bold text-ink-primary">内容加载失败，请稍后重试</h1>
      <p className="mt-2 max-w-sm text-body text-ink-muted">服务暂时不可用，你可以重试或稍后再访问。</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 inline-flex h-10 items-center rounded-btn bg-brand px-5 text-body font-medium text-white hover:bg-brand-hover"
      >
        重试
      </button>
    </div>
  );
}
