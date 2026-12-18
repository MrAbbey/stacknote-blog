import Link from 'next/link';
import { ComingSoon } from '@/components/common/ComingSoon';

export default function DraftsPage() {
  return (
    <ComingSoon title="草稿箱" description="草稿箱页面暂未开放，可在文章管理中按状态筛选草稿。" backHref="/admin/posts?status=DRAFT" backLabel="查看文章管理中的草稿">
      <Link href="/admin" className="inline-flex h-10 items-center rounded-btn border border-line bg-surface-card px-5 text-body text-ink-secondary hover:border-line-strong">
        返回工作台
      </Link>
    </ComingSoon>
  );
}
