'use client';

import { apiFetch, apiDownload } from '@/lib/api/client';
import type {
  AdminPostDetail,
  AdminPostListItem,
  DashboardOverview,
  EditorPayload,
  HotSearchItem,
  LoginResponse,
  PageResult,
  PostCard,
  PostDetail,
  PostStats,
  SiteInfo,
  SubscriptionResult,
  SubscriptionType,
  TagItem,
  TopicDto,
  UploadResult,
  UserMe,
} from '@/types';

// ---------- 认证 ----------
export function login(email: string, password: string, rememberMe: boolean) {
  return apiFetch<LoginResponse>('/api/auth/login', { method: 'POST', body: { email, password, rememberMe }, auth: false });
}
export function logout() {
  return apiFetch<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' });
}
export function getMe(token?: string | null) {
  return apiFetch<UserMe>('/api/auth/me', { token });
}

// ---------- 公开站（客户端使用场景：分类下拉、订阅、标签联想等） ----------
export function getSite() {
  return apiFetch<SiteInfo>('/api/public/site', { auth: false });
}
export function getTopics() {
  return apiFetch<{ items: TopicDto[] }>('/api/public/topics', { auth: false });
}
export function getHotTags(limit = 10) {
  return apiFetch<{ items: TagItem[] }>(`/api/public/tags/hot?limit=${limit}`, { auth: false });
}
export function getHotSearches(limit = 5) {
  return apiFetch<{ items: HotSearchItem[] }>(`/api/public/search/hot?limit=${limit}`, { auth: false });
}
export function subscribe(email: string, type: SubscriptionType, topicSlug?: string) {
  return apiFetch<SubscriptionResult>('/api/public/subscriptions', {
    method: 'POST',
    body: { email, type, ...(type === 'TOPIC' ? { topicSlug } : {}) },
    auth: false,
  });
}

// ---------- 后台 ----------
export function getOverview(days = 30, token?: string | null) {
  return apiFetch<DashboardOverview>(`/api/admin/dashboard/overview?days=${days}`, { token });
}
export function getPostStats(token?: string | null) {
  return apiFetch<PostStats>('/api/admin/posts/stats', { token });
}
export interface AdminPostQuery {
  page?: number;
  size?: number;
  status?: string;
  categoryId?: number | string;
  keyword?: string;
  sort?: string;
}
function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
}
export function getAdminPosts(query: AdminPostQuery, token?: string | null) {
  return apiFetch<PageResult<AdminPostListItem>>(`/api/admin/posts${buildQuery({ ...query })}`, { token });
}
export function getAdminPost(id: number | string, token?: string | null) {
  return apiFetch<AdminPostDetail>(`/api/admin/posts/${id}`, { token });
}
export function createPost(payload: EditorPayload, token?: string | null) {
  return apiFetch<AdminPostDetail>('/api/admin/posts', { method: 'POST', body: payload, token });
}
export function patchPost(id: number | string, mode: 'AUTOSAVE' | 'MANUAL', payload: EditorPayload, token?: string | null) {
  return apiFetch<AdminPostDetail>(`/api/admin/posts/${id}?mode=${mode}`, { method: 'PATCH', body: payload, token });
}
export function deletePost(id: number | string, token?: string | null) {
  return apiFetch<{ deleted: boolean; id: number }>(`/api/admin/posts/${id}`, { method: 'DELETE', token });
}
export function publishPost(id: number | string, publishAt: string | null, token?: string | null) {
  return apiFetch<AdminPostDetail>(`/api/admin/posts/${id}/publish`, { method: 'POST', body: { publishAt }, token });
}
export function withdrawPost(id: number | string, token?: string | null) {
  return apiFetch<AdminPostDetail>(`/api/admin/posts/${id}/withdraw`, { method: 'POST', token });
}
export function unpublishPost(id: number | string, token?: string | null) {
  return apiFetch<AdminPostDetail>(`/api/admin/posts/${id}/unpublish`, { method: 'POST', token });
}
export function uploadImage(file: File, scene: 'cover' | 'content', token?: string | null) {
  const fd = new FormData();
  fd.append('file', file);
  return apiFetch<UploadResult>(`/api/admin/uploads/images?scene=${scene}`, { method: 'POST', body: fd, token, timeoutMs: 60000 });
}
export function exportPosts(query: AdminPostQuery, token?: string | null) {
  return apiDownload('/api/admin/posts/export', { status: query.status, categoryId: query.categoryId, keyword: query.keyword }, token);
}

export type { PostCard, PostDetail };
