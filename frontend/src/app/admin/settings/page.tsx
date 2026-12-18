import Link from 'next/link';
import { ComingSoon } from '@/components/common/ComingSoon';

export default function SettingsPage() {
  return (
    <ComingSoon title="设置" description="设置页面暂未开放。">
      <Link href="/admin" className="inline-flex h-10 items-center rounded-btn border border-line bg-surface-card px-5 text-body text-ink-secondary hover:border-line-strong">
        返回工作台
      </Link>
    </ComingSoon>
  );
}
