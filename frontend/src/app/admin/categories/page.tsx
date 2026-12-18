import Link from 'next/link';
import { ComingSoon } from '@/components/common/ComingSoon';

export default function CategoriesPage() {
  return (
    <ComingSoon title="分类标签" description="分类与标签管理页面暂未开放，目前分类与标签可在文章编辑器中设置。">
      <Link href="/admin" className="inline-flex h-10 items-center rounded-btn border border-line bg-surface-card px-5 text-body text-ink-secondary hover:border-line-strong">
        返回工作台
      </Link>
    </ComingSoon>
  );
}
