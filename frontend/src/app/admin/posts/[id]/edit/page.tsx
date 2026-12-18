'use client';

import { useParams } from 'next/navigation';
import { EditorShell } from '@/components/editor/EditorShell';

export default function EditPostPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : Array.isArray(params?.id) ? params.id[0] : '';
  return <EditorShell postId={id} />;
}
