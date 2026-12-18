import { redirect } from 'next/navigation';
import { serverApi } from '@/lib/api/server';
import type { TopicDto } from '@/types';

export const dynamic = 'force-dynamic';

const DEFAULT_TOPIC_SLUG = 'engineering';

export default async function TopicsIndexPage() {
  // 注意：redirect() 通过抛出 NEXT_REDIRECT 实现，必须放在 try/catch 之外，避免被捕获后丢失跳转
  let slug = DEFAULT_TOPIC_SLUG;
  try {
    const res = await serverApi<{ items: TopicDto[] }>('/api/public/topics');
    if (res.items[0]) slug = res.items[0].slug;
  } catch {
    // 接口不可用时回退默认专题 slug
  }
  redirect(`/topics/${slug}`);
}
