import { ComingSoon } from '@/components/common/ComingSoon';

export const metadata = { title: '关于' };

export default function AboutPage() {
  return <ComingSoon title="关于 StackNote" description="关于页面即将上线，我们正在整理站点与作者介绍。" backHref="/" backLabel="返回首页" />;
}
