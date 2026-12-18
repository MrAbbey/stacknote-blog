import { pageOf } from '@/lib/api/client';
import { estimateReadingMinutes, estimateWordCount } from '@/lib/format';
import {
  HOT_KEYWORDS,
  buildInitialState,
  computeToc,
  displayStatusOf,
  type MockPost,
  type MockState,
  type MockUser,
} from './data';
import type {
  AdminPostDetail,
  AdminPostListItem,
  CoverVariant,
  DashboardOverview,
  DisplayStatus,
  EditorPayload,
  FieldError,
  HomeResponse,
  PageResult,
  PostCard,
  PostDetail,
  SearchResponse,
  SubscriptionType,
  TopicDto,
  UserMe,
  Visibility,
} from '@/types';

class MockError extends Error {
  code: string;
  status: number;
  fieldErrors?: FieldError[];

  constructor(status: number, code: string, message: string, fieldErrors?: FieldError[]) {
    super(message);
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** 状态存放在 globalThis，dev 热更新后保持会话内变更 */
const g = globalThis as unknown as { __snMockState?: MockState };
const STORAGE_KEY = '__snMockState_v1';

function serialize(st: MockState) {
  return JSON.stringify({ ...st, revokedTokens: Array.from(st.revokedTokens) });
}
function deserialize(raw: string): MockState | null {
  try {
    const obj = JSON.parse(raw);
    return { ...obj, revokedTokens: new Set<string>(obj.revokedTokens || []) } as MockState;
  } catch {
    return null;
  }
}
function persist() {
  if (typeof window === 'undefined' || !g.__snMockState) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, serialize(g.__snMockState));
  } catch {
    // 忽略存储异常
  }
}
function state(): MockState {
  if (!g.__snMockState) {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          const restored = deserialize(raw);
          if (restored) {
            g.__snMockState = restored;
            return g.__snMockState;
          }
        }
      } catch {
        // 忽略
      }
    }
    g.__snMockState = buildInitialState();
  }
  return g.__snMockState;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------- 认证与会话 ----------------
function makeToken(user: MockUser, rememberMe: boolean): { token: string; expiresIn: number; expiresAt: string } {
  const ttl = rememberMe ? 2592000 : 86400;
  const exp = Date.now() + ttl * 1000;
  const jti = Math.random().toString(36).slice(2, 10);
  return {
    token: `mock.${user.id}.${exp}.${jti}`,
    expiresIn: ttl,
    expiresAt: new Date(exp).toISOString(),
  };
}

function parseToken(token?: string | null): { user: MockUser; jti: string; exp: number } {
  if (!token) throw new MockError(401, 'AUTH_TOKEN_MISSING', '未登录或缺少访问令牌');
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'mock') throw new MockError(401, 'AUTH_TOKEN_INVALID', '无效的访问令牌');
  const uid = Number(parts[1]);
  const exp = Number(parts[2]);
  const jti = parts[3];
  const user = state().users.find((u) => u.id === uid);
  if (!user) throw new MockError(401, 'AUTH_TOKEN_INVALID', '无效的访问令牌');
  if (Date.now() > exp) throw new MockError(401, 'AUTH_TOKEN_EXPIRED', '登录已过期，请重新登录');
  if (state().revokedTokens.has(jti)) throw new MockError(401, 'AUTH_TOKEN_REVOKED', '登录已失效，请重新登录');
  return { user, jti, exp };
}

function requireUser(token?: string | null): MockUser {
  return parseToken(token).user;
}

function meDto(u: MockUser): UserMe {
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    title: u.title,
    bio: u.bio,
    role: u.role,
  };
}

// ---------------- DTO 转换 ----------------
function isPublic(p: MockPost): boolean {
  return p.status === 'PUBLISHED' && p.visibility === 'PUBLIC' && !!p.publishedAt && new Date(p.publishedAt).getTime() <= Date.now();
}

function topicOf(categoryId: number) {
  return state().topics.find((t) => t.id === categoryId);
}

function catRef(categoryId: number) {
  const t = topicOf(categoryId);
  return t ? { id: t.id, name: t.name, slug: t.slug } : { id: 0, name: '', slug: '' };
}

function subRef(categoryId: number, subId: number | null) {
  if (!subId) return null;
  const t = topicOf(categoryId);
  const c = t?.children.find((x) => x.id === subId);
  return c ? { id: c.id, name: c.name, slug: c.slug } : null;
}

function authorOf(userId: number) {
  const u = state().users.find((x) => x.id === userId);
  return { id: u?.id ?? 0, displayName: u?.displayName ?? '作者', avatarUrl: u?.avatarUrl ?? null, title: u?.title ?? null };
}

function cardOf(p: MockPost): PostCard {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    summary: p.summary,
    coverImageUrl: p.coverImageUrl,
    coverVariant: p.coverVariant,
    category: catRef(p.categoryId),
    subCategory: subRef(p.categoryId, p.subCategoryId),
    author: authorOf(p.authorId),
    publishedAt: p.publishedAt ?? p.createdAt,
    readingTimeMinutes: p.readingTimeMinutes,
  };
}

function tagDtos(names: string[]) {
  const st = state();
  return names.map((name) => {
    const t = st.tags.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return { id: t?.id ?? 0, name };
  });
}

function publicPostsSorted(): MockPost[] {
  return state()
    .posts.filter(isPublic)
    .sort((a, b) => new Date(b.publishedAt!).getTime() - new Date(a.publishedAt!).getTime());
}

function detailOf(p: MockPost, sortedPublic: MockPost[]): PostDetail {
  const idx = sortedPublic.findIndex((x) => x.id === p.id);
  const prevPost = idx > 0 ? sortedPublic[idx - 1] : null;
  const nextPost = idx >= 0 && idx < sortedPublic.length - 1 ? sortedPublic[idx + 1] : null;
  const related = sortedPublic.filter((x) => x.id !== p.id && x.categoryId === p.categoryId).slice(0, 3);
  const pool = [...related];
  for (const x of sortedPublic) {
    if (pool.length >= 3) break;
    if (x.id !== p.id && !pool.some((r) => r.id === x.id)) pool.push(x);
  }
  const u = state().users.find((x) => x.id === p.authorId);
  return {
    ...cardOf(p),
    contentMd: p.contentMd,
    toc: computeToc(p.contentMd),
    tags: tagDtos(p.tags),
    author: { ...authorOf(p.authorId), bio: u?.bio ?? null },
    updatedAt: p.updatedAt,
    wordCount: p.wordCount,
    viewCount: p.viewCount,
    seo: { title: null, description: p.seoDescription },
    prev: prevPost ? { id: prevPost.id, title: prevPost.title, slug: prevPost.slug } : null,
    next: nextPost ? { id: nextPost.id, title: nextPost.title, slug: nextPost.slug } : null,
    relatedPosts: pool.slice(0, 3).map(cardOf),
  };
}

function adminItemOf(p: MockPost): AdminPostListItem {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug || null,
    summary: p.summary || null,
    status: p.status,
    displayStatus: displayStatusOf(p),
    category: p.categoryId ? catRef(p.categoryId) : null,
    subCategory: subRef(p.categoryId, p.subCategoryId),
    tags: tagDtos(p.tags),
    author: { id: p.authorId, displayName: authorOf(p.authorId).displayName },
    coverImageUrl: p.coverImageUrl,
    coverVariant: p.coverVariant,
    visibility: p.visibility,
    viewCount: p.viewCount,
    readingTimeMinutes: p.readingTimeMinutes,
    wordCount: p.wordCount,
    publishAt: p.publishAt,
    publishedAt: p.publishedAt,
    submittedAt: p.submittedAt,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function adminDetailOf(p: MockPost): AdminPostDetail {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug || null,
    summary: p.summary || null,
    contentMd: p.contentMd,
    status: p.status,
    displayStatus: displayStatusOf(p),
    categoryId: p.categoryId || null,
    subCategoryId: p.subCategoryId,
    category: p.categoryId ? catRef(p.categoryId) : null,
    subCategory: subRef(p.categoryId, p.subCategoryId),
    tags: tagDtos(p.tags),
    visibility: p.visibility,
    coverImageUrl: p.coverImageUrl,
    coverVariant: p.coverVariant,
    seoDescription: p.seoDescription,
    publishAt: p.publishAt,
    publishedAt: p.publishedAt,
    submittedAt: p.submittedAt,
    wordCount: p.wordCount,
    readingTimeMinutes: p.readingTimeMinutes,
    viewCount: p.viewCount,
    author: { id: p.authorId, displayName: authorOf(p.authorId).displayName },
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function topicDto(t: ReturnType<typeof topicOf> & object): TopicDto {
  const pubs = publicPostsSorted().filter((p) => p.categoryId === t.id);
  const latest = pubs[0]?.publishedAt ?? null;
  return {
    id: t.id,
    name: t.name,
    slug: t.slug,
    description: t.description,
    accentColor: t.accentColor,
    postCount: pubs.length,
    updatedAt: latest,
    subCategories: t.children.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      postCount: pubs.filter((p) => p.subCategoryId === c.id).length,
    })),
  };
}

function hotTagDtos(limit = 10) {
  const pubs = publicPostsSorted();
  const st = state();
  const counts = new Map<string, number>();
  pubs.forEach((p) => p.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  return Array.from(counts.entries())
    .map(([name, postCount]) => ({ id: st.tags.find((t) => t.name === name)?.id ?? 0, name, postCount }))
    .sort((a, b) => b.postCount - a.postCount)
    .slice(0, limit);
}

function slugify(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 3) return ascii.slice(0, 100);
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `post-${ymd}-${Math.random().toString(36).slice(2, 6)}`;
}

function ensureTags(names: string[]) {
  const st = state();
  names.forEach((name) => {
    if (!st.tags.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      st.tags.push({ id: st.nextTagId++, name });
    }
  });
}

function recalc(p: MockPost) {
  p.wordCount = estimateWordCount(p.contentMd);
  p.readingTimeMinutes = estimateReadingMinutes(p.wordCount);
}

// ---------------- 路由处理 ----------------
async function route(method: string, path: string, query: URLSearchParams, body: any, token?: string | null): Promise<any> {
  const st = state();
  const seg = path.replace(/^\/api\/?/, '').split('/').filter(Boolean);

  // ===== 公开站 =====
  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'site') {
    const pubs = publicPostsSorted();
    return {
      name: 'StackNote',
      slogan: '写给工程师的技术笔记',
      description: '每周更新，只讲能落地的经验。从源码断点到发布流水线，把踩过的坑写成可复用的方法。',
      stats: {
        postCount: pubs.length,
        topicCount: st.topics.length,
        categoryCount: st.topics.length + st.topics.reduce((s, t) => s + t.children.length, 0),
        updateFrequency: '每周更新',
      },
    };
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'home') {
    const pubs = publicPostsSorted();
    const page = Number(query.get('page') || 1);
    const size = Number(query.get('size') || 3);
    const featured = pubs.find((p) => p.isFeatured) ?? null;
    const admin = st.users.find((u) => u.id === 1)!;
    const latest = pageOf(pubs.map(cardOf), page, size);
    const home: HomeResponse = {
      site: { name: 'StackNote', slogan: '写给工程师的技术笔记', description: '每周更新，只讲能落地的经验。' },
      stats: {
        postCount: pubs.length,
        topicCount: st.topics.length,
        categoryCount: st.topics.length + st.topics.reduce((s, t) => s + t.children.length, 0),
        updateFrequency: '每周更新',
      },
      featuredPost: featured ? cardOf(featured) : null,
      latest,
      author: {
        id: admin.id,
        displayName: admin.displayName,
        avatarUrl: admin.avatarUrl,
        title: '后端工程师 · 写架构与故障复盘',
        bio: admin.bio,
        postCount: pubs.filter((p) => p.authorId === admin.id).length,
      },
      hotTags: hotTagDtos(10),
    };
    return home;
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'posts' && seg.length === 2) {
    let list = publicPostsSorted();
    const topicSlug = query.get('topicSlug');
    const subSlug = query.get('subCategorySlug');
    const tagId = query.get('tagId');
    if (topicSlug) {
      const topic = st.topics.find((t) => t.slug === topicSlug);
      if (!topic) throw new MockError(404, 'TOPIC_NOT_FOUND', '专题不存在');
      list = list.filter((p) => p.categoryId === topic.id);
      if (subSlug) {
        const sub = topic.children.find((c) => c.slug === subSlug);
        if (!sub) throw new MockError(404, 'CATEGORY_NOT_FOUND', '分类不存在');
        list = list.filter((p) => p.subCategoryId === sub.id);
      }
    } else if (subSlug) {
      list = [];
    }
    if (tagId) {
      const tag = st.tags.find((t) => String(t.id) === tagId);
      if (tag) list = list.filter((p) => p.tags.some((t) => t.toLowerCase() === tag.name.toLowerCase()));
    }
    const sort = query.get('sort');
    if (sort === 'published_at,asc') list = [...list].reverse();
    const page = Number(query.get('page') || 1);
    const size = Number(query.get('size') || 6);
    return pageOf(list.map(cardOf), page, size) as PageResult<PostCard>;
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'posts' && seg.length === 3) {
    const slug = decodeURIComponent(seg[2]);
    const pubs = publicPostsSorted();
    const p = pubs.find((x) => x.slug === slug);
    if (!p) throw new MockError(404, 'ARTICLE_NOT_FOUND', '文章不存在');
    // 浏览计数（同访客 1 小时去重在后端实现；mock 每次请求简单 +1）
    if (!p.publishedAt || new Date(p.publishedAt).getTime() < Date.now() - 1000) {
      p.viewCount += 1;
    }
    return detailOf(p, pubs);
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'topics' && seg.length === 2) {
    return { items: st.topics.map((t) => topicDto(t as any)) };
  }
  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'topics' && seg.length === 3) {
    const t = st.topics.find((x) => x.slug === seg[2]);
    if (!t) throw new MockError(404, 'TOPIC_NOT_FOUND', '专题不存在');
    return topicDto(t as any);
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'tags' && seg[2] === 'hot') {
    return { items: hotTagDtos(Number(query.get('limit') || 10)) };
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'search' && seg[2] === 'hot') {
    return { items: HOT_KEYWORDS.slice(0, Number(query.get('limit') || 5)) };
  }

  if (method === 'GET' && seg[0] === 'public' && seg[1] === 'search' && seg.length === 2) {
    const q = (query.get('q') || '').trim();
    if (!q) throw new MockError(422, 'SEARCH_KEYWORD_REQUIRED', '请输入搜索关键词');
    const kw = q.toLowerCase();
    const pubs = publicPostsSorted();
    const scored = pubs
      .map((p) => {
        let score = 0;
        if (p.title.toLowerCase().includes(kw)) score += 3;
        if (p.summary.toLowerCase().includes(kw)) score += 2;
        if (p.tags.some((t) => t.toLowerCase().includes(kw))) score += 2;
        if (p.contentMd.toLowerCase().includes(kw)) score += 1;
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || new Date(b.p.publishedAt!).getTime() - new Date(a.p.publishedAt!).getTime())
      .map((x) => x.p);
    const page = Number(query.get('page') || 1);
    const size = Number(query.get('size') || 5);
    let related: string[];
    if (kw === '对比度') {
      related = ['对比度计算', 'WCAG AA', '深色模式', '正文颜色', '无障碍'];
    } else if (scored.length > 0) {
      const counts = new Map<string, number>();
      scored.forEach((p) => p.tags.forEach((t) => { if (t.toLowerCase() !== kw) counts.set(t, (counts.get(t) ?? 0) + 1); }));
      related = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5).map((e) => e[0]);
    } else {
      related = HOT_KEYWORDS.map((h) => h.keyword).filter((k) => k.toLowerCase() !== kw).slice(0, 5);
    }
    const res: SearchResponse = {
      keyword: q,
      tookMs: 42,
      ...pageOf(scored.map(cardOf), page, size),
      hotSearches: HOT_KEYWORDS.slice(0, 5),
      relatedSearches: related,
    };
    return res;
  }

  if (method === 'POST' && seg[0] === 'public' && seg[1] === 'subscriptions') {
    const email = String(body?.email ?? '').trim().toLowerCase();
    const type = String(body?.type ?? '') as SubscriptionType;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      throw new MockError(422, 'SUBSCRIPTION_INVALID_EMAIL', '邮箱格式不正确', [{ field: 'email', message: '邮箱格式不正确' }]);
    }
    if (!['UPDATE', 'TOPIC', 'WEEKLY'].includes(type)) {
      throw new MockError(400, 'COMMON_BAD_REQUEST', '订阅类型不合法');
    }
    let categoryId: number | null = null;
    let topic = null as null | { id: number; name: string; slug: string };
    if (type === 'TOPIC') {
      const slug = String(body?.topicSlug ?? '');
      const t = st.topics.find((x) => x.slug === slug);
      if (!t) throw new MockError(404, 'TOPIC_NOT_FOUND', '专题不存在');
      categoryId = t.id;
      topic = { id: t.id, name: t.name, slug: t.slug };
    }
    const existing = st.subscriptions.find((s) => s.email === email && s.type === type && s.categoryId === categoryId);
    if (existing) return { id: existing.id, email, type, topic, alreadySubscribed: true, subscribedAt: existing.createdAt };
    const sub = { id: st.nextSubId++, email, type, categoryId, createdAt: new Date().toISOString() };
    st.subscriptions.push(sub);
    return { id: sub.id, email, type, topic, alreadySubscribed: false, subscribedAt: sub.createdAt };
  }

  // ===== 认证 =====
  if (method === 'POST' && seg[0] === 'auth' && seg[1] === 'login') {
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');
    const rememberMe = Boolean(body?.rememberMe);
    if (!email || !password) {
      const fieldErrors: FieldError[] = [];
      if (!email) fieldErrors.push({ field: 'email', message: '邮箱不能为空' });
      if (!password) fieldErrors.push({ field: 'password', message: '密码不能为空' });
      throw new MockError(422, 'COMMON_VALIDATION_FAILED', '参数校验失败', fieldErrors);
    }
    const user = st.users.find((u) => u.email === email && u.password === password);
    if (!user) throw new MockError(401, 'AUTH_INVALID_CREDENTIALS', '邮箱或密码错误');
    if (!user.enabled) throw new MockError(403, 'AUTH_ACCOUNT_DISABLED', '账号已被禁用');
    const t = makeToken(user, rememberMe);
    return { token: t.token, tokenType: 'Bearer', expiresIn: t.expiresIn, expiresAt: t.expiresAt, user: meDto(user) };
  }

  if (method === 'POST' && seg[0] === 'auth' && seg[1] === 'logout') {
    if (token) {
      try {
        const { jti } = parseToken(token);
        st.revokedTokens.add(jti);
      } catch {
        // 幂等：无效令牌也返回成功
      }
    }
    return { loggedOut: true };
  }

  if (method === 'GET' && seg[0] === 'auth' && seg[1] === 'me') {
    return meDto(requireUser(token));
  }

  // ===== 后台 =====
  if (seg[0] === 'admin') {
    const user = requireUser(token);
    // 权限范围：ADMIN 全部，AUTHOR 仅本人
    const visiblePosts = () => (user.role === 'ADMIN' ? st.posts : st.posts.filter((p) => p.authorId === user.id));

    if (method === 'GET' && seg[1] === 'dashboard' && seg[2] === 'overview') {
      const days = Math.min(90, Math.max(7, Number(query.get('days') || 30)));
      const scope = visiblePosts();
      const month = new Date().toISOString().slice(0, 7);
      const target = 8;
      // Mock 使用与原型/种子数据一致的指标数值
      const totalViews = 128400;
      const avgReading = 8.2;
      const monthlyPublished = 6;
      const trend = Array.from({ length: days }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (days - 1 - i));
        const base = i >= days - 10 ? 4500 + (i - (days - 10)) * 320 : 2000 + ((i * 173) % 1800);
        return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, views: base };
      });
      const totalScope = scope.length || 1;
      const dist = st.topics.map((t) => {
        const c = scope.filter((p) => p.categoryId === t.id).length;
        return { categoryId: t.id as number | null, name: t.name, slug: t.slug as string | null, postCount: c, percent: Math.round((c / totalScope) * 1000) / 10 };
      });
      const overview: DashboardOverview = {
        user: { id: user.id, displayName: user.displayName, avatarUrl: user.avatarUrl, title: user.title, role: user.role },
        generatedAt: new Date().toISOString(),
        metrics: {
          totalViews: { value: totalViews, changePercent: 18.2, changeLabel: '较上月' },
          newSubscribers: { value: 1284, changePercent: 9.6, changeLabel: '较上月' },
          monthlyPublished: { value: monthlyPublished, target, completionPercent: Math.min(100, Math.round((monthlyPublished / target) * 100)), month, changeLabel: '本月' },
          avgReadingTime: { value: avgReading, unit: 'min', changeMinutes: 0.4, changeLabel: '较上月' },
        },
        readingTrend: trend,
        categoryDistribution: dist,
        recentActivities: [
          { id: 'act-1', type: 'AUTOSAVE', postId: 1, postTitle: 'JSch 算法协商失败：一次 SSH 握手超时的完整排查', message: '「JSch 算法协商失败」自动保存', badge: '已保存', badgeTone: 'neutral', occurredAt: new Date(Date.now() - 30 * 60000).toISOString() },
          { id: 'act-2', type: 'SUBMITTED_REVIEW', postId: 9, postTitle: 'Spring Boot repackage 与 Shade 插件冲突排查', message: '「Spring Boot 插件冲突」提交审核', badge: '审核中', badgeTone: 'warning', occurredAt: new Date(Date.now() - 3 * 3600000).toISOString() },
          { id: 'act-3', type: 'PUBLISHED', postId: 2, postTitle: '深色界面对比度陷阱：别再用纯白当正文色', message: '「深色界面对比度陷阱」发布成功', badge: '已发布', badgeTone: 'success', occurredAt: new Date(Date.now() - 26 * 3600000).toISOString() },
          { id: 'sub-1', type: 'SUBSCRIPTIONS_ADDED', postId: null, postTitle: null, message: '新增订阅 128 人', badge: '订阅', badgeTone: 'info', occurredAt: new Date(Date.now() - 2 * 86400000).toISOString() },
          { id: 'act-4', type: 'DRAFT_SAVED', postId: 11, postTitle: '代码覆盖率标准怎么落地才不流于形式', message: '「代码覆盖率标准」存为草稿', badge: '草稿', badgeTone: 'neutral', occurredAt: new Date(Date.now() - 3 * 86400000).toISOString() },
        ],
        counts: {
          total: scope.length,
          published: scope.filter((p) => p.status === 'PUBLISHED').length,
          draft: scope.filter((p) => p.status === 'DRAFT').length,
          reviewing: scope.filter((p) => p.status === 'REVIEWING').length,
          scheduled: scope.filter((p) => p.status === 'PUBLISHED' && !p.publishedAt).length,
        },
      };
      return overview;
    }

    if (method === 'GET' && seg[1] === 'posts' && seg[2] === 'stats') {
      const scope = visiblePosts();
      const total = scope.length;
      const published = scope.filter((p) => p.status === 'PUBLISHED').length;
      const draft = scope.filter((p) => p.status === 'DRAFT').length;
      const reviewing = scope.filter((p) => p.status === 'REVIEWING').length;
      const scheduled = scope.filter((p) => p.status === 'PUBLISHED' && !p.publishedAt).length;
      return {
        total,
        published,
        draft,
        reviewing,
        scheduled,
        publishedPercent: total ? Math.round((published / total) * 1000) / 10 : 0,
        totalChangeFromLastMonth: 6,
      };
    }

    if (method === 'GET' && seg[1] === 'posts' && seg[2] === 'export') {
      // 真实路径为 apiDownload → mockExport；此处兜底
      throw new MockError(400, 'COMMON_BAD_REQUEST', '请使用导出下载');
    }

    if (seg[1] === 'posts' && seg.length === 2) {
      if (method === 'GET') {
        let list = visiblePosts();
        const status = query.get('status') || 'ALL';
        const categoryId = query.get('categoryId');
        const keyword = (query.get('keyword') || '').trim().toLowerCase();
        if (status === 'DRAFT') list = list.filter((p) => p.status === 'DRAFT');
        else if (status === 'REVIEWING') list = list.filter((p) => p.status === 'REVIEWING');
        else if (status === 'SCHEDULED') list = list.filter((p) => displayStatusOf(p) === 'SCHEDULED');
        else if (status === 'PUBLISHED') list = list.filter((p) => displayStatusOf(p) === 'PUBLISHED');
        if (categoryId) {
          const cid = Number(categoryId);
          list = list.filter((p) => p.categoryId === cid || p.subCategoryId === cid);
        }
        if (keyword) {
          list = list.filter(
            (p) => p.title.toLowerCase().includes(keyword) || p.summary.toLowerCase().includes(keyword) || p.tags.some((t) => t.toLowerCase().includes(keyword)),
          );
        }
        const sort = query.get('sort') || 'updatedAt,desc';
        list = [...list].sort((a, b) => {
          if (sort === 'updatedAt,asc') return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          if (sort === 'publishedAt,desc') return new Date(b.publishedAt ?? 0).getTime() - new Date(a.publishedAt ?? 0).getTime();
          if (sort === 'viewCount,desc') return b.viewCount - a.viewCount;
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
        const page = Number(query.get('page') || 1);
        const size = Number(query.get('size') || 10);
        return pageOf(list.map(adminItemOf), page, size);
      }
      if (method === 'POST') {
        const now = new Date().toISOString();
        const p = body ?? {};
        const post: MockPost = {
          id: st.nextPostId++,
          title: String(p.title ?? ''),
          slug: String(p.slug ?? ''),
          summary: String(p.summary ?? ''),
          contentMd: String(p.contentMd ?? ''),
          categoryId: p.categoryId ?? 0,
          subCategoryId: p.subCategoryId ?? null,
          tags: Array.isArray(p.tags) ? p.tags : [],
          authorId: user.id,
          status: 'DRAFT',
          visibility: (p.visibility ?? 'PUBLIC') as Visibility,
          coverImageUrl: p.coverImageUrl ?? null,
          coverVariant: (p.coverVariant ?? 'ORANGE') as CoverVariant,
          isFeatured: false,
          seoDescription: p.seoDescription ?? null,
          publishAt: p.publishAt ?? null,
          publishedAt: null,
          submittedAt: null,
          wordCount: 0,
          readingTimeMinutes: 1,
          viewCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        if (post.slug) {
          if (st.posts.some((x) => x.slug === post.slug)) throw new MockError(409, 'ARTICLE_SLUG_CONFLICT', 'URL Slug 已被占用', [{ field: 'slug', message: 'Slug 已存在' }]);
        } else if (post.title.trim()) {
          post.slug = slugify(post.title);
        }
        ensureTags(post.tags);
        recalc(post);
        st.posts.push(post);
        return adminDetailOf(post);
      }
    }

    if (seg[1] === 'posts' && seg.length === 3) {
      const id = Number(seg[2]);
      const p = st.posts.find((x) => x.id === id);
      if (!p) throw new MockError(404, 'ARTICLE_NOT_FOUND', '文章不存在');
      if (user.role !== 'ADMIN' && p.authorId !== user.id) throw new MockError(403, 'AUTH_FORBIDDEN', '无权访问该资源');

      if (method === 'GET') return adminDetailOf(p);

      if (method === 'PATCH') {
        const b = (body ?? {}) as EditorPayload;
        const mode = query.get('mode') === 'AUTOSAVE' ? 'AUTOSAVE' : 'MANUAL';
        if (b.title !== undefined && b.title !== null) p.title = String(b.title);
        if (b.contentMd !== undefined && b.contentMd !== null) p.contentMd = String(b.contentMd);
        if (b.summary !== undefined) p.summary = b.summary === null ? '' : String(b.summary);
        if (b.seoDescription !== undefined) p.seoDescription = b.seoDescription === null ? null : String(b.seoDescription);
        if (b.coverImageUrl !== undefined) p.coverImageUrl = b.coverImageUrl === null ? null : String(b.coverImageUrl);
        if (b.coverVariant !== undefined && b.coverVariant !== null) p.coverVariant = b.coverVariant;
        if (b.visibility !== undefined && b.visibility !== null) p.visibility = b.visibility;
        if (b.tags !== undefined) {
          p.tags = Array.isArray(b.tags) ? b.tags : [];
          ensureTags(p.tags);
        }
        if (b.publishAt !== undefined) p.publishAt = b.publishAt === null ? null : String(b.publishAt);
        if (b.categoryId !== undefined) {
          if (b.categoryId === null) p.categoryId = 0;
          else {
            const t = st.topics.find((x) => x.id === Number(b.categoryId));
            if (!t) throw new MockError(404, 'CATEGORY_NOT_FOUND', '分类不存在');
            p.categoryId = t.id;
            if (p.subCategoryId && !t.children.some((c) => c.id === p.subCategoryId)) p.subCategoryId = null;
          }
        }
        if (b.subCategoryId !== undefined) {
          if (b.subCategoryId === null) p.subCategoryId = null;
          else {
            const t = topicOf(p.categoryId);
            if (!t || !t.children.some((c) => c.id === Number(b.subCategoryId))) {
              throw new MockError(422, 'ARTICLE_SUBCATEGORY_INVALID', '子分类不属于所选专题', [{ field: 'subCategoryId', message: '子分类不属于所选专题' }]);
            }
            p.subCategoryId = Number(b.subCategoryId);
          }
        }
        if (b.slug !== undefined) {
          const s = String(b.slug ?? '').trim();
          if (!s) {
            p.slug = p.title.trim() ? slugify(p.title) : p.slug;
          } else {
            if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) || s.length < 3 || s.length > 120) {
              throw new MockError(422, 'COMMON_VALIDATION_FAILED', 'URL Slug 格式不正确', [{ field: 'slug', message: 'Slug 仅允许小写字母、数字与连字符（3–120 位）' }]);
            }
            if (st.posts.some((x) => x.slug === s && x.id !== p.id)) {
              throw new MockError(409, 'ARTICLE_SLUG_CONFLICT', 'URL Slug 已被占用', [{ field: 'slug', message: 'Slug 已存在' }]);
            }
            p.slug = s;
          }
        }
        if (!p.slug && p.title.trim()) p.slug = slugify(p.title);
        recalc(p);
        const now = new Date().toISOString();
        p.updatedAt = now;
        return { ...adminDetailOf(p), savedMode: mode, savedAt: now };
      }

      if (method === 'DELETE') {
        st.posts = st.posts.filter((x) => x.id !== id);
        return { deleted: true, id };
      }
    }

    if (seg[1] === 'posts' && seg.length === 4 && method === 'POST') {
      const id = Number(seg[2]);
      const action = seg[3];
      const p = st.posts.find((x) => x.id === id);
      if (!p) throw new MockError(404, 'ARTICLE_NOT_FOUND', '文章不存在');
      if (user.role !== 'ADMIN' && p.authorId !== user.id) throw new MockError(403, 'AUTH_FORBIDDEN', '无权访问该资源');
      const now = new Date().toISOString();
      if (action === 'publish') {
        if (body && Object.prototype.hasOwnProperty.call(body, 'publishAt')) {
          const pa = body.publishAt;
          if (pa) {
            if (new Date(pa).getTime() <= Date.now()) {
              throw new MockError(422, 'ARTICLE_SCHEDULE_TIME_INVALID', '定时发布时间必须晚于当前时间', [{ field: 'publishAt', message: '定时发布时间必须晚于当前时间' }]);
            }
            p.publishAt = pa;
          } else {
            p.publishAt = null;
          }
        }
        if (p.status === 'PUBLISHED') return adminDetailOf(p);
        // 完整性校验
        if (!p.title.trim()) throw new MockError(422, 'ARTICLE_TITLE_REQUIRED', '请填写文章标题', [{ field: 'title', message: '请填写文章标题' }]);
        if (!p.contentMd.trim()) throw new MockError(422, 'ARTICLE_CONTENT_REQUIRED', '请填写文章正文', [{ field: 'contentMd', message: '请填写文章正文' }]);
        if (!p.categoryId || !topicOf(p.categoryId)) throw new MockError(422, 'ARTICLE_CATEGORY_REQUIRED', '请选择文章分类', [{ field: 'categoryId', message: '请选择文章分类' }]);
        if (!p.summary.trim()) p.summary = `${p.contentMd.replace(/[#>*`\-\[\]()!]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)}…`;
        if (user.role === 'AUTHOR') {
          p.status = 'REVIEWING';
          p.submittedAt = now;
        } else {
          p.status = 'PUBLISHED';
          if (p.publishAt && new Date(p.publishAt).getTime() > Date.now()) {
            p.publishedAt = null;
          } else {
            p.publishedAt = now;
            p.publishAt = now;
          }
          p.submittedAt = p.submittedAt ?? now;
        }
        p.updatedAt = now;
        return adminDetailOf(p);
      }
      if (action === 'withdraw') {
        if (p.status !== 'REVIEWING') throw new MockError(409, 'ARTICLE_INVALID_STATUS_TRANSITION', '当前状态不允许该操作');
        p.status = 'DRAFT';
        p.updatedAt = now;
        return adminDetailOf(p);
      }
      if (action === 'unpublish') {
        if (p.status !== 'PUBLISHED') throw new MockError(409, 'ARTICLE_INVALID_STATUS_TRANSITION', '当前状态不允许该操作');
        p.status = 'DRAFT';
        p.publishedAt = null;
        p.publishAt = null;
        p.updatedAt = now;
        return adminDetailOf(p);
      }
    }

    if (seg[1] === 'uploads' && seg[2] === 'images' && method === 'POST') {
      const file = body instanceof FormData ? (body.get('file') as File | null) : null;
      if (!file) throw new MockError(400, 'UPLOAD_FILE_EMPTY', '请选择要上传的文件');
      if (file.size > 5 * 1024 * 1024) throw new MockError(413, 'UPLOAD_FILE_TOO_LARGE', '图片大小不能超过 5MB');
      const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowed.includes(file.type)) throw new MockError(415, 'UPLOAD_UNSUPPORTED_TYPE', '仅支持 JPG、PNG、WebP、GIF 图片');
      const scene = query.get('scene') || 'cover';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675"><rect width="1200" height="675" fill="#161A20"/><circle cx="900" cy="180" r="260" fill="#FF5A36"/><circle cx="260" cy="560" r="200" fill="#4CC9F0"/><text x="60" y="100" font-family="sans-serif" font-size="40" fill="#F2F5F8">${scene === 'cover' ? 'Mock Cover' : 'Mock Content Image'}</text></svg>`;
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      return { url, fileName: file.name, size: file.size, contentType: file.type, width: 1200, height: 675 };
    }
  }

  throw new MockError(404, 'COMMON_NOT_FOUND', `未匹配的 Mock 接口：${method} ${path}`);
}

export async function mockDispatch<T>(method: string, fullPath: string, body?: any, token?: string | null): Promise<T> {
  const [path, queryString = ''] = fullPath.split('?');
  const query = new URLSearchParams(queryString);
  await delay(80);
  try {
    const data = await route(method.toUpperCase(), path, query, body, token);
    persist();
    return data as T;
  } catch (e) {
    if (e instanceof MockError) {
      const { ApiError } = await import('@/lib/api/client');
      throw new ApiError(e.code, e.message, e.status, e.fieldErrors);
    }
    throw e;
  }
}

const CSV_HEADERS = ['ID', '标题', '摘要', '专题', '子分类', '状态', '可见性', '标签', '作者', '阅读量', '字数', '预计阅读时长(分钟)', '创建时间', '更新时间', '发布时间', '定时发布时间', 'Slug'];

function csvCell(v: unknown): string {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function mockExport(fullPath: string, token?: string | null): Promise<{ blob: Blob; filename: string }> {
  const [path, queryString = ''] = fullPath.split('?');
  const query = new URLSearchParams(queryString);
  const st = state();
  const user = requireUser(token);
  const statusLabel: Record<DisplayStatus, string> = { DRAFT: '草稿', REVIEWING: '审核中', SCHEDULED: '定时发布', PUBLISHED: '已发布' };
  let list = user.role === 'ADMIN' ? st.posts : st.posts.filter((p) => p.authorId === user.id);
  const status = query.get('status') || 'ALL';
  const categoryId = query.get('categoryId');
  const keyword = (query.get('keyword') || '').trim().toLowerCase();
  if (status === 'DRAFT') list = list.filter((p) => p.status === 'DRAFT');
  else if (status === 'REVIEWING') list = list.filter((p) => p.status === 'REVIEWING');
  else if (status === 'SCHEDULED') list = list.filter((p) => displayStatusOf(p) === 'SCHEDULED');
  else if (status === 'PUBLISHED') list = list.filter((p) => displayStatusOf(p) === 'PUBLISHED');
  if (categoryId) {
    const cid = Number(categoryId);
    list = list.filter((p) => p.categoryId === cid || p.subCategoryId === cid);
  }
  if (keyword) list = list.filter((p) => p.title.toLowerCase().includes(keyword) || p.summary.toLowerCase().includes(keyword) || p.tags.some((t) => t.toLowerCase().includes(keyword)));
  list = [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  const rows = list.map((p) => [
    p.id, p.title, p.summary, catRef(p.categoryId).name, subRef(p.categoryId, p.subCategoryId)?.name ?? '', statusLabel[displayStatusOf(p)],
    p.visibility === 'PUBLIC' ? '公开' : '私密', p.tags.join('|'), authorOf(p.authorId).displayName, p.viewCount, p.wordCount, p.readingTimeMinutes,
    p.createdAt, p.updatedAt, p.publishedAt ?? '', p.publishAt ?? '', p.slug,
  ]);
  const csv = '﻿' + [CSV_HEADERS, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  const d = new Date();
  // 与后端/裁决一致：stacknote-posts-YYYYMMDD.csv
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  void path;
  return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename: `stacknote-posts-${stamp}.csv` };
}
