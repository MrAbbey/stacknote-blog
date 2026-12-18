import Link from 'next/link';
import { ComingSoon } from '@/components/common/ComingSoon';

export default function AnalyticsPage() {
  return (
    <ComingSoon title="数据统计" description="完整数据报表即将上线，可在工作台查看近 30 天的内容表现概览。">
      <Link href="/admin" className="inline-flex h-10 items-center rounded-btn border border-line bg-surface-card px-5 text-body text-ink-secondary hover:border-line-strong">
        返回工作台
      </Link>
    </ComingSoon>
  );
}
