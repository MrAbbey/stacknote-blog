'use client';

import { Suspense } from 'react';
import { PostsView } from '@/components/admin/PostsView';
import { Skeleton } from '@/components/ui';

export default function AdminPostsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-40" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-card" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-card" />
        </div>
      }
    >
      <PostsView />
    </Suspense>
  );
}
