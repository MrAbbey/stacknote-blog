import Link from 'next/link';
import { Clock } from 'lucide-react';

export function ComingSoon({
  title,
  description,
  backHref = '/',
  backLabel = '返回首页',
  children,
}: {
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center sm:py-28">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface-panel text-accent">
        <Clock className="h-6 w-6" />
      </div>
      <h1 className="text-h-2xl font-bold text-ink-primary">{title}</h1>
      <p className="mt-3 text-body text-ink-muted">{description}</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={backHref}
          className="inline-flex h-10 items-center justify-center rounded-btn bg-brand px-5 text-body font-medium text-white hover:bg-brand-hover"
        >
          {backLabel}
        </Link>
        {children}
      </div>
    </div>
  );
}
