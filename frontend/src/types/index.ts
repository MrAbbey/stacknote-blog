// 与《后端设计文档》第 4 章 REST API 契约对应的前端类型定义

export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
  timestamp: string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
}

export type CoverVariant = 'ORANGE' | 'CYAN' | 'DUSK' | 'NONE';
export type PostStatus = 'DRAFT' | 'REVIEWING' | 'PUBLISHED';
export type DisplayStatus = 'DRAFT' | 'REVIEWING' | 'PUBLISHED' | 'SCHEDULED';
export type Role = 'ADMIN' | 'AUTHOR';
export type Visibility = 'PUBLIC' | 'PRIVATE';
export type SubscriptionType = 'UPDATE' | 'TOPIC' | 'WEEKLY';
export type BadgeTone = 'neutral' | 'info' | 'warning' | 'success';

export interface CategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface TagItem {
  id: number;
  name: string;
  postCount?: number;
}

export interface UserPublic {
  id: number;
  displayName: string;
  avatarUrl: string | null;
  title: string | null;
}

export interface UserMe extends UserPublic {
  email: string;
  bio: string | null;
  role: Role;
}

export interface PostCard {
  id: number;
  title: string;
  slug: string;
  summary: string;
  coverImageUrl: string | null;
  coverVariant: CoverVariant;
  category: CategoryRef;
  subCategory: CategoryRef | null;
  author: UserPublic;
  publishedAt: string;
  readingTimeMinutes: number;
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface PostNavRef {
  id: number;
  title: string;
  slug: string;
}

export interface PostDetail {
  id: number;
  title: string;
  slug: string;
  summary: string;
  contentMd: string;
  toc: TocItem[];
  coverImageUrl: string | null;
  coverVariant: CoverVariant;
  category: CategoryRef;
  subCategory: CategoryRef | null;
  tags: TagItem[];
  author: UserPublic & { bio: string | null };
  publishedAt: string;
  updatedAt: string;
  readingTimeMinutes: number;
  wordCount: number;
  viewCount: number;
  seo: { title: string | null; description: string | null };
  prev: PostNavRef | null;
  next: PostNavRef | null;
  relatedPosts: PostCard[];
}

export interface SubCategoryDto extends CategoryRef {
  postCount: number;
}

export interface TopicDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  accentColor: string | null;
  postCount: number;
  updatedAt: string | null;
  subCategories: SubCategoryDto[];
}

export interface SiteStats {
  postCount: number;
  topicCount: number;
  categoryCount: number;
  updateFrequency: string;
}

export interface SiteInfo {
  name: string;
  slogan: string;
  description: string;
  stats: SiteStats;
}

export interface HomeAuthor extends UserPublic {
  bio: string | null;
  postCount: number;
}

export interface HomeResponse {
  site: { name: string; slogan: string; description: string };
  stats: SiteStats;
  featuredPost: PostCard | null;
  latest: PageResult<PostCard>;
  author: HomeAuthor;
  hotTags: TagItem[];
}

export interface HotSearchItem {
  keyword: string;
  count: number;
}

export interface SearchResponse extends PageResult<PostCard> {
  keyword: string;
  tookMs: number;
  hotSearches: HotSearchItem[];
  relatedSearches: string[];
}

export interface SubscriptionResult {
  id: number;
  email: string;
  type: SubscriptionType;
  topic: CategoryRef | null;
  alreadySubscribed: boolean;
  subscribedAt: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  expiresAt: string;
  user: UserMe;
}

export interface DashboardOverview {
  user: UserPublic & { role: Role };
  generatedAt: string;
  metrics: {
    totalViews: { value: number; changePercent: number | null; changeLabel: string };
    newSubscribers: { value: number; changePercent: number | null; changeLabel: string };
    monthlyPublished: { value: number; target: number; completionPercent: number; month: string; changeLabel: string };
    avgReadingTime: { value: number; unit: string; changeMinutes: number; changeLabel: string };
  };
  readingTrend: { date: string; views: number }[];
  categoryDistribution: { categoryId: number | null; name: string; slug: string | null; postCount: number; percent: number }[];
  recentActivities: {
    id: string;
    type: string;
    postId: number | null;
    postTitle: string | null;
    message: string;
    badge: string;
    badgeTone: BadgeTone;
    occurredAt: string;
  }[];
  counts: { total: number; published: number; draft: number; reviewing: number; scheduled: number };
}

export interface PostStats {
  total: number;
  published: number;
  draft: number;
  reviewing: number;
  scheduled: number;
  publishedPercent: number;
  totalChangeFromLastMonth: number;
}

export interface AdminPostListItem {
  id: number;
  title: string;
  slug: string | null;
  summary: string | null;
  status: PostStatus;
  displayStatus: DisplayStatus;
  category: CategoryRef | null;
  subCategory: CategoryRef | null;
  tags: TagItem[];
  author: { id: number; displayName: string };
  coverImageUrl: string | null;
  coverVariant: CoverVariant;
  visibility: Visibility;
  viewCount: number;
  readingTimeMinutes: number;
  wordCount: number;
  publishAt: string | null;
  publishedAt: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPostDetail {
  id: number;
  title: string;
  slug: string | null;
  summary: string | null;
  contentMd: string;
  status: PostStatus;
  displayStatus: DisplayStatus;
  categoryId: number | null;
  subCategoryId: number | null;
  category: CategoryRef | null;
  subCategory: CategoryRef | null;
  tags: TagItem[];
  visibility: Visibility;
  coverImageUrl: string | null;
  coverVariant: CoverVariant;
  seoDescription: string | null;
  publishAt: string | null;
  publishedAt: string | null;
  submittedAt: string | null;
  wordCount: number;
  readingTimeMinutes: number;
  viewCount: number;
  author: { id: number; displayName: string };
  createdAt: string;
  updatedAt: string;
  savedMode?: 'MANUAL' | 'AUTOSAVE';
  savedAt?: string;
}

export interface EditorPayload {
  title?: string;
  summary?: string | null;
  contentMd?: string;
  categoryId?: number | null;
  subCategoryId?: number | null;
  tags?: string[];
  visibility?: Visibility;
  coverImageUrl?: string | null;
  coverVariant?: CoverVariant;
  seoDescription?: string | null;
  slug?: string;
  publishAt?: string | null;
}

export interface UploadResult {
  url: string;
  fileName: string;
  size: number;
  contentType: string;
  width: number | null;
  height: number | null;
}
