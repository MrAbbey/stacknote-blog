import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    template: '%s · StackNote',
    default: 'StackNote — 写给工程师的技术笔记',
  },
  description: '每周更新，只讲能落地的经验。从源码断点到发布流水线，把踩过的坑写成可复用的方法。',
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: 'StackNote',
    title: 'StackNote — 写给工程师的技术笔记',
    description: '每周更新，只讲能落地的经验。',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* 字体：Noto Sans SC / Inter / JetBrains Mono；离线时自动回退系统字体（见 globals.css 变量） */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;500&family=Noto+Sans+SC:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-surface-base font-sans text-body text-ink-primary antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-btn focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
        >
          跳到正文
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
