'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui';

export function SearchBar({ initialKeyword = '' }: { initialKeyword?: string }) {
  const router = useRouter();
  const [kw, setKw] = useState(initialKeyword);
  useEffect(() => {
    setKw(initialKeyword);
  }, [initialKeyword]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = kw.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function clear() {
    setKw('');
    if (initialKeyword) router.push('/search');
  }

  return (
    <form onSubmit={submit} role="search" className="flex items-center gap-2 rounded-card border border-line bg-surface-input p-1.5 focus-within:border-line-strong">
      <Search className="ml-2 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
      <input
        value={kw}
        onChange={(e) => setKw(e.target.value)}
        placeholder="搜索文章、标签…"
        aria-label="搜索关键词"
        maxLength={50}
        className="h-9 min-w-0 flex-1 bg-transparent px-1 text-body text-ink-primary placeholder:text-ink-faint focus:outline-none"
      />
      {kw && (
        <button type="button" onClick={clear} aria-label="清空关键词" className="rounded-full p-1.5 text-ink-muted hover:bg-surface-panel hover:text-ink-primary">
          <X className="h-4 w-4" />
        </button>
      )}
      <Button type="submit" size="md" className="px-5">
        搜索
      </Button>
    </form>
  );
}
