'use client';

import { isValidElement, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/components/ui';
import { rehypeHeadingIds } from '@/lib/markdown/headingIds';

// ---------- Callout 提示块（GitHub 风格 Alert） ----------
function collectText(node: unknown): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join('');
  if (isValidElement(node)) return collectText((node.props as { children?: unknown }).children);
  return '';
}

function stripMarker(node: ReactNode, marker: string, state: { done: boolean }): ReactNode {
  if (state.done) return node;
  if (typeof node === 'string') {
    const idx = node.indexOf(marker);
    if (idx >= 0) {
      state.done = true;
      return node.slice(0, idx) + node.slice(idx + marker.length).replace(/^\s+/, '');
    }
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((child) => stripMarker(child, marker, state));
  }
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    const next = stripMarker(props.children, marker, state);
    return { ...(node as any), props: { ...(props as any), children: next } };
  }
  return node;
}

const CALLOUTS: Record<string, { title: string; tone: 'warning' | 'tip' | 'note' }> = {
  WARNING: { title: '踩坑提示', tone: 'warning' },
  CAUTION: { title: '踩坑提示', tone: 'warning' },
  TIP: { title: '建议', tone: 'tip' },
  NOTE: { title: '提示', tone: 'note' },
  IMPORTANT: { title: '提示', tone: 'note' },
};

function Callout({ children }: { children: ReactNode }) {
  const full = collectText(children).trim();
  const m = full.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/);
  if (!m) {
    return (
      <blockquote className="my-5 rounded-card border-l-[3px] border-brand bg-surface-card px-4 py-3 text-body text-ink-secondary">
        {children}
      </blockquote>
    );
  }
  const marker = m[0].trim();
  const conf = CALLOUTS[m[1]] || CALLOUTS.NOTE;
  const content = stripMarker(children, marker, { done: false });
  const toneCls =
    conf.tone === 'warning'
      ? 'border-brand bg-[#1D1412]'
      : conf.tone === 'tip'
        ? 'border-accent bg-[#0F1B21]'
        : 'border-line-strong bg-surface-card';
  const titleCls = conf.tone === 'warning' ? 'text-status-reviewing' : conf.tone === 'tip' ? 'text-accent' : 'text-ink-secondary';
  return (
    <div className={cn('my-5 rounded-card border-l-[3px] px-4 py-3.5 text-body leading-relaxed text-ink-secondary', toneCls)}>
      <p className={cn('mb-1.5 text-caption font-semibold', titleCls)}>{conf.title}</p>
      <div className="[&>p:last-child]:mb-0 [&>p]:mb-0">{content}</div>
    </div>
  );
}

// ---------- 代码块（语言标签 + 复制按钮） ----------
function PreBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  let lang = '';
  if (isValidElement(children)) {
    const cls = (children.props as { className?: string }).className || '';
    const lm = cls.match(/language-([a-zA-Z0-9+-]+)/);
    if (lm) lang = lm[1];
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(preRef.current?.textContent || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 忽略剪贴板权限错误
    }
  }
  return (
    <div className="my-5 overflow-hidden rounded-card border border-line bg-surface-input">
      <div className="flex items-center justify-between border-b border-line/60 px-4 py-1.5">
        <span className="font-mono text-micro uppercase tracking-wide text-ink-faint">{lang || 'text'}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="复制代码"
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-caption text-ink-muted transition-colors hover:text-ink-primary"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-status-success" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? '已复制' : '复制'}
        </button>
      </div>
      <pre ref={preRef} className="overflow-x-auto whitespace-pre p-4 font-mono text-[13px] leading-6 [overflow-wrap:normal]">
        {children}
      </pre>
    </div>
  );
}

export function MarkdownContent({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('min-w-0 break-words text-body-lg text-ink-secondary [overflow-wrap:anywhere]', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, rehypeHeadingIds]}
        components={{
          h2: ({ node: _node, children, ...props }: any) => (
            <h2 {...props} className="mb-4 mt-10 scroll-mt-24 text-h-lg font-bold text-ink-primary">
              {children}
            </h2>
          ),
          h3: ({ node: _node, children, ...props }: any) => (
            <h3 {...props} className="mb-3 mt-8 scroll-mt-24 text-h-md font-semibold text-ink-primary">
              {children}
            </h3>
          ),
          p: ({ children }: any) => <p className="mb-4 leading-7">{children}</p>,
          a: ({ node: _node, children, href }: any) => (
            <a href={href} className="text-accent hover:underline" target={href?.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
              {children}
            </a>
          ),
          ul: ({ children }: any) => <ul className="mb-4 list-disc space-y-2 pl-6">{children}</ul>,
          ol: ({ children }: any) => <ol className="mb-4 list-decimal space-y-2 pl-6">{children}</ol>,
          li: ({ children }: any) => <li className="leading-7">{children}</li>,
          blockquote: ({ children }: any) => <Callout>{children}</Callout>,
          pre: ({ children }: any) => <PreBlock>{children}</PreBlock>,
          code: ({ node: _node, className: cls, children, ...props }: any) =>
            cls && /language-|hljs/.test(cls) ? (
              <code className={cls} {...props}>
                {children}
              </code>
            ) : (
              <code className="break-words rounded bg-surface-panel px-1.5 py-0.5 font-mono text-[13px] text-accent [overflow-wrap:anywhere]" {...props}>
                {children}
              </code>
            ),
          img: ({ node: _node, src, alt }: any) => (
            <img src={typeof src === 'string' ? src : ''} alt={alt || ''} loading="lazy" className="my-5 w-full rounded-card border border-line" />
          ),
          hr: () => <hr className="my-8 border-line" />,
          table: ({ children }: any) => (
            <div className="my-5 overflow-x-auto rounded-card border border-line">
              <table className="w-full text-body">{children}</table>
            </div>
          ),
          th: ({ children }: any) => <th className="border-b border-line bg-surface-panel px-3 py-2 text-left font-medium">{children}</th>,
          td: ({ children }: any) => <td className="border-b border-line px-3 py-2">{children}</td>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
