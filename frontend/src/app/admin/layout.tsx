import type { Metadata } from 'next';
import { AdminShell } from '@/components/layout/AdminShell';

export const metadata: Metadata = {
  title: '作者后台',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
