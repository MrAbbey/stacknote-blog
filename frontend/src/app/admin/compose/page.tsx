import { redirect } from 'next/navigation';

export default function ComposeRedirectPage() {
  redirect('/admin/posts/new');
}
