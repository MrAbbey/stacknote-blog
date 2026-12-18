import type { CoverVariant, DisplayStatus, PostStatus, Role, Visibility } from '@/types';
import { estimateReadingMinutes, estimateWordCount } from '@/lib/format';

export interface MockUser {
  id: number;
  email: string;
  password: string;
  displayName: string;
  avatarUrl: string | null;
  title: string;
  bio: string;
  role: Role;
  enabled: boolean;
}

export interface MockTopic {
  id: number;
  slug: string;
  name: string;
  description: string;
  accentColor: string;
  sortOrder: number;
  children: { id: number; slug: string; name: string }[];
}

export interface MockPost {
  id: number;
  title: string;
  slug: string;
  summary: string;
  contentMd: string;
  categoryId: number;
  subCategoryId: number | null;
  tags: string[];
  authorId: number;
  status: PostStatus;
  visibility: Visibility;
  coverImageUrl: string | null;
  coverVariant: CoverVariant;
  isFeatured: boolean;
  seoDescription: string | null;
  publishAt: string | null;
  publishedAt: string | null;
  submittedAt: string | null;
  wordCount: number;
  readingTimeMinutes: number;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MockSubscription {
  id: number;
  email: string;
  type: 'UPDATE' | 'TOPIC' | 'WEEKLY';
  categoryId: number | null;
  createdAt: string;
}

export interface MockState {
  users: MockUser[];
  topics: MockTopic[];
  posts: MockPost[];
  subscriptions: MockSubscription[];
  revokedTokens: Set<string>;
  nextPostId: number;
  nextSubId: number;
  nextTagId: number;
  tags: { id: number; name: string }[];
}

export const USERS: MockUser[] = [
  {
    id: 1,
    email: 'you@stacknote.dev',
    password: 'StackNote@2026',
    displayName: '陈默',
    avatarUrl: null,
    title: '高级工程师',
    bio: '记录生产环境里那些不会写进文档的坑，每月两篇长文。',
    role: 'ADMIN',
    enabled: true,
  },
  {
    id: 2,
    email: 'lin@stacknote.dev',
    password: 'StackNote@2026',
    displayName: '林知夏',
    avatarUrl: null,
    title: '前端工程师 · 设计系统与无障碍',
    bio: '关注设计系统、可访问性与深色界面的工程落地。',
    role: 'AUTHOR',
    enabled: true,
  },
  {
    id: 3,
    email: 'zhou@stacknote.dev',
    password: 'StackNote@2026',
    displayName: '周野',
    avatarUrl: null,
    title: 'SRE · 发布与可观测性',
    bio: '发布流水线、可观测性与告警治理的实践者。',
    role: 'AUTHOR',
    enabled: true,
  },
];

export const TOPICS: MockTopic[] = [
  {
    id: 1,
    slug: 'engineering',
    name: '工程实践',
    description: '一线工程师的故障复盘与架构取舍：只写踩过的坑，不给没上过生产环境的建议。',
    accentColor: '#FF5A36',
    sortOrder: 1,
    children: [
      { id: 6, slug: 'troubleshooting', name: '故障排查' },
      { id: 7, slug: 'architecture', name: '架构设计' },
      { id: 8, slug: 'deployment', name: '发布部署' },
      { id: 9, slug: 'observability', name: '可观测性' },
      { id: 10, slug: 'security', name: '安全' },
    ],
  },
  {
    id: 2,
    slug: 'design-systems',
    name: '设计系统',
    description: '设计语言、组件规范与可访问性的落地记录。',
    accentColor: '#4CC9F0',
    sortOrder: 2,
    children: [
      { id: 11, slug: 'color-contrast', name: '色彩与对比度' },
      { id: 12, slug: 'design-tokens', name: '设计令牌' },
    ],
  },
  {
    id: 3,
    slug: 'productivity',
    name: '效率工具',
    description: '把重复劳动收成一条命令的工具与方法。',
    accentColor: '#9BE15D',
    sortOrder: 3,
    children: [],
  },
  {
    id: 4,
    slug: 'engineering-quality',
    name: '研发质量',
    description: '测试、覆盖率与工程规范的务实实践。',
    accentColor: '#FFB020',
    sortOrder: 4,
    children: [],
  },
  {
    id: 5,
    slug: 'weekly-picks',
    name: '每周精选',
    description: '每周值得读的工程文章与工具合集。',
    accentColor: '#B388FF',
    sortOrder: 5,
    children: [],
  },
];

const TAG_NAMES = [
  '工程实践', '设计系统', 'SSH', '深色模式', '发布流程', '可观测性', '效率工具', '对比度', 'WCAG AA', '无障碍',
  '对比度计算', '正文颜色', '设计令牌', '灰度发布', 'Spring Boot', '代码覆盖率', '自动化测试', '告警收敛', '终端配色', '发布清单',
  '故障排查', '架构设计', '安全', '色彩与对比度', 'JSch', 'SFTP', 'CSS', 'Java',
];

export const HOT_KEYWORDS: { keyword: string; count: number }[] = [
  { keyword: '深色模式', count: 1200 },
  { keyword: 'SSH 握手失败', count: 860 },
  { keyword: '对比度', count: 540 },
  { keyword: '发布流程', count: 420 },
  { keyword: '设计令牌', count: 310 },
  { keyword: '对比度计算', count: 120 },
  { keyword: 'WCAG AA', count: 90 },
  { keyword: '灰度发布', count: 75 },
  { keyword: '告警收敛', count: 60 },
  { keyword: '代码覆盖率', count: 45 },
];

function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

function isoDaysAgo(days: number, hour = 9, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

function richContent(title: string, code: string, lang: string, warn: string, tip: string): string {
  return `## 01 问题现象

在生产环境中，${title} 的问题反复出现。客户端日志停在握手阶段，没有抛出可用的异常堆栈；服务端指标表面正常，但批量作业的失败率在高峰时段明显上升。

\`\`\`${lang}
${code}
\`\`\`

> [!WARNING]
> ${warn}

## 02 根因定位

我们按最小复现、日志对照、源码断点三步缩小范围。关键线索来自协议版本与默认配置之间的差异：默认参数在客户端升级后不再匹配服务端的支持列表。

### 2.1 最小复现

先写一个最小脚本复现问题，再逐步替换变量，确认触发条件只在特定组合下出现。

\`\`\`bash
for i in $(seq 1 20); do curl -s -o /dev/null -w "%{http_code}\\n" http://localhost:8080/health; done
\`\`\`

## 03 解决方案与边界

修复方案考虑到回滚成本与兼容窗口：

- 优先修复服务端配置，使其支持新的默认算法，而不是在客户端降级；
- 保留旧算法作为灰度期间的兼容路径，并设置下线日期；
- 在发布清单中加入启动前的自检命令，避免同类问题再次上线。

![示意图](/api/files/seed/diagram-jsch.png)

> [!TIP]
> ${tip}`;
}

const HANDBOOK = '```';

const JSCH_CONTENT = `## 01 问题现象

生产环境 SFTP 连接在批量作业中频繁超时，客户端日志停在 Kex 协商阶段，没有抛出可用的异常堆栈。问题在发布窗口后开始出现，受影响的是每天凌晨的同步任务。

${HANDBOOK}java
session.setConfig("kex", "diffie-hellman-group1-sha1");
session.setConfig("server_host_key", "ssh-rsa");
session.connect(30000); // Kex 协商通过
${HANDBOOK}

> [!WARNING]
> 踩坑提示：先把协商算法列表打出来，再谈兼容性；没有交集时，任何超时重试都是浪费时间。

## 02 根因定位

对比抓包与服务端配置发现：服务端只支持 SHA-1 系列算法，而 JSch 2.28.0 默认列表已移除该算法。两者没有交集，导致握手在算法协商阶段就失败了。

### 2.1 为什么不建议在客户端加固

在客户端硬编码旧算法只能临时恢复，无法覆盖后续新增的作业节点；更合理的方向是推动服务端升级算法族。

${HANDBOOK}java
// JSch 默认配置示例
JSch jsch = new JSch();
Session session = jsch.getSession("deploy", "sftp.internal", 22);
session.setConfig("StrictHostKeyChecking", "yes");
session.connect(30000);
${HANDBOOK}

## 03 解决方案与边界

短期规避与长期修复并行：先在发布清单中增加算法自检，再推动服务端升级。

- 升级服务端到支持新算法族的版本，并保留旧配置一个发布窗口；
- 在客户端配置中显式声明算法列表，避免隐式依赖默认值；
- 对同类的 SSH 连接建立拨测，握手失败时第一时间告警。

![示意图](/api/files/seed/diagram-jsch.png)

> [!TIP]
> 建议：把“协商算法列表”加入上线前自检清单，比事后排查省下数小时。

## 04 结论

根因是算法族不匹配，而非网络或证书问题。临时方案已验证，长期需要推动服务端升级算法族。`;

function makePost(partial: Omit<MockPost, 'wordCount' | 'readingTimeMinutes'>): MockPost {
  const wordCount = estimateWordCount(partial.contentMd);
  return { ...partial, wordCount, readingTimeMinutes: estimateReadingMinutes(wordCount) };
}

export function buildInitialPosts(): MockPost[] {
  const posts: MockPost[] = [];
  let id = 1;
  const add = (
    p: Partial<MockPost> & { title: string; slug: string; categoryId: number; authorId: number },
  ) => {
    const content = p.contentMd ?? richContent(p.title, 'System.out.println("hello");', 'java', '请先在测试环境验证算法列表，再变更生产配置。', '把复现步骤写成脚本，排障时间可以缩短一半。');
    const summary = p.summary ?? `${p.title}：从现象到根因的完整复盘。`;
    const status = p.status ?? 'PUBLISHED';
    const publishedAt = status === 'PUBLISHED' ? (p.publishedAt ?? isoDaysAgo(20, 9)) : null;
    posts.push(
      makePost({
        id: id++,
        title: p.title,
        slug: p.slug,
        summary,
        contentMd: content,
        categoryId: p.categoryId,
        subCategoryId: p.subCategoryId ?? null,
        tags: p.tags ?? [],
        authorId: p.authorId,
        status,
        visibility: p.visibility ?? 'PUBLIC',
        coverImageUrl: p.coverImageUrl ?? null,
        coverVariant: p.coverVariant ?? 'ORANGE',
        isFeatured: p.isFeatured ?? false,
        seoDescription: p.seoDescription ?? null,
        publishAt: p.publishAt ?? (status === 'PUBLISHED' ? publishedAt : null),
        publishedAt,
        submittedAt: p.submittedAt ?? null,
        viewCount: p.viewCount ?? 0,
        createdAt: p.createdAt ?? isoDaysAgo(30, 10),
        updatedAt: p.updatedAt ?? (publishedAt ?? isoDaysAgo(2, 11, 32)),
      }),
    );
  };

  // ---- 12 篇示例内容 ----
  add({
    title: 'JSch 算法协商失败：一次 SSH 握手超时的完整排查',
    slug: 'jsch-ssh-negotiation-failure',
    summary: '从抓包到源码断点，还原生产环境 SSH 握手失败的根因，并给出可落地的临时规避与长期修复方案。',
    contentMd: JSCH_CONTENT,
    categoryId: 1,
    subCategoryId: 6,
    tags: ['SSH', 'JSch', 'SFTP'],
    authorId: 1,
    status: 'PUBLISHED',
    coverVariant: 'ORANGE',
    isFeatured: true,
    seoDescription: '从 JSch 算法协商失败定位到生产 SFTP 服务端仅支持 SHA-1 的完整过程。',
    publishedAt: isoDaysAgo(9, 9),
    viewCount: 12400,
    createdAt: isoDaysAgo(11, 20, 15),
    updatedAt: isoDaysAgo(9, 9),
  });
  add({
    title: '深色界面对比度陷阱：别再用纯白当正文色',
    slug: 'dark-mode-contrast-trap',
    summary: '为什么 #FFFFFF 在大面积深色背景上反而更累眼，以及一套可量化的取色与校验方法。',
    categoryId: 2,
    subCategoryId: 11,
    tags: ['对比度', '深色模式', 'WCAG AA', '正文颜色', '设计系统'],
    authorId: 2,
    coverVariant: 'CYAN',
    publishedAt: isoDaysAgo(14, 9),
    viewCount: 8900,
    updatedAt: isoDaysAgo(14, 9),
  });
  add({
    title: '把重复的发布流程收成一条命令',
    slug: 'automate-release-pipeline',
    summary: '从 12 步手工操作到 1 条脚本：可复用的发布清单模板与回滚策略。',
    categoryId: 3,
    tags: ['发布流程', '效率工具', '发布清单'],
    authorId: 3,
    coverVariant: 'ORANGE',
    publishedAt: isoDaysAgo(21, 9),
    viewCount: 6200,
    updatedAt: isoDaysAgo(21, 9),
  });
  add({
    title: '把单体拆成服务之前，先回答这五个问题',
    slug: 'before-splitting-monolith',
    summary: '拆分不是目的。什么时候不该拆、拆完的运维成本谁承担，比技术选型更重要。',
    categoryId: 1,
    subCategoryId: 7,
    tags: ['架构设计', '工程实践'],
    authorId: 1,
    coverVariant: 'DUSK',
    publishedAt: isoDaysAgo(18, 9),
    viewCount: 5400,
    updatedAt: isoDaysAgo(18, 9),
  });
  add({
    title: '灰度发布卡在 5%：一次配置中心雪崩的复盘',
    slug: 'canary-release-config-center-outage',
    summary: '一个键值推送把 200 台机器同时打挂，问题不在配置，而在发布节奏没有刹车。',
    categoryId: 1,
    subCategoryId: 8,
    tags: ['灰度发布', '发布流程', '可观测性'],
    authorId: 3,
    coverVariant: 'CYAN',
    publishedAt: isoDaysAgo(25, 9),
    viewCount: 4100,
    updatedAt: isoDaysAgo(25, 9),
  });
  add({
    title: '告警太多等于没有告警：收敛噪声的三个步骤',
    slug: 'alert-noise-reduction',
    summary: '从 1400 条日告警到 60 条，我们删掉了什么、合并了什么、又新加了什么。',
    categoryId: 1,
    subCategoryId: 9,
    tags: ['告警收敛', '可观测性'],
    authorId: 2,
    coverVariant: 'CYAN',
    publishedAt: isoDaysAgo(26, 9),
    viewCount: 3600,
    updatedAt: isoDaysAgo(26, 9),
  });
  add({
    title: '用 WCAG 工具量化配色对比度：一份可复用的检查清单',
    slug: 'wcag-contrast-checklist',
    summary: '正文 4.5:1、大字 3:1 只是底线。把对比度检查放进设计系统，而不是靠设计师肉眼判断。',
    categoryId: 2,
    subCategoryId: 11,
    tags: ['对比度', 'WCAG AA', '对比度计算', '无障碍'],
    authorId: 2,
    coverVariant: 'DUSK',
    publishedAt: isoDaysAgo(29, 9),
    viewCount: 3200,
    updatedAt: isoDaysAgo(29, 9),
  });
  add({
    title: '终端配色与对比度：日志高亮为什么在深色背景下失效',
    slug: 'terminal-color-contrast',
    summary: 'ANSI 16 色在深色主题下的实际亮度差异，以及我们重新映射调色板的完整记录。',
    categoryId: 1,
    subCategoryId: 9,
    tags: ['对比度', '终端配色', '深色模式'],
    authorId: 3,
    coverVariant: 'ORANGE',
    publishedAt: isoDaysAgo(36, 9),
    viewCount: 2900,
    updatedAt: isoDaysAgo(36, 9),
  });
  add({
    title: 'Spring Boot repackage 与 Shade 插件冲突排查',
    slug: 'spring-boot-repackage-shade-conflict',
    summary: '打包阶段依赖冲突导致启动失败，定位到两个插件对同一份清单文件的覆盖问题。',
    categoryId: 1,
    subCategoryId: 8,
    tags: ['Spring Boot', '发布流程'],
    authorId: 1,
    status: 'REVIEWING',
    coverVariant: 'ORANGE',
    submittedAt: isoDaysAgo(2, 10, 18),
    createdAt: isoDaysAgo(4, 15, 0),
    updatedAt: isoDaysAgo(2, 10, 18),
  });
  add({
    title: '用 MINA SSHD 复现 Kex 协商失败',
    slug: 'mina-sshd-reproduce-kex-failure',
    summary: '搭一个本地 SFTP 服务端，稳定复现算法协商失败，便于回归验证修复方案。',
    categoryId: 1,
    subCategoryId: 10,
    tags: ['SSH', '安全'],
    authorId: 1,
    status: 'DRAFT',
    coverVariant: 'CYAN',
    createdAt: isoDaysAgo(1, 9, 0),
    updatedAt: isoDaysAgo(1, 10, 5),
  });
  add({
    title: '代码覆盖率标准怎么落地才不流于形式',
    slug: 'code-coverage-practices',
    summary: '覆盖率数字不是目标：分层设定阈值、聚焦变更行覆盖率，才让团队真正愿意写测试。',
    categoryId: 4,
    tags: ['代码覆盖率', '自动化测试'],
    authorId: 1,
    status: 'REVIEWING',
    coverVariant: 'DUSK',
    submittedAt: isoDaysAgo(1, 14, 0),
    createdAt: isoDaysAgo(3, 11, 0),
    updatedAt: isoDaysAgo(1, 14, 0),
  });
  add({
    title: 'Visual Regression 在暗色主题下的落地实践',
    slug: 'visual-regression-dark-theme',
    summary: '截图基线在深色主题下噪声更大，如何降低抖动并让回归结果真正可读。',
    categoryId: 2,
    subCategoryId: 11,
    tags: ['无障碍', '自动化测试', '设计系统'],
    authorId: 2,
    status: 'DRAFT',
    coverVariant: 'CYAN',
    createdAt: isoDaysAgo(2, 10, 0),
    updatedAt: isoDaysAgo(2, 16, 0),
  });

  // ---- 生成剩余文章，凑齐 48 篇（研发质量：4 已发布 + 1 审核中）----
  const generated: { title: string; cat: number; sub: number | null; tags: string[]; author: number; variant: CoverVariant; status?: PostStatus; reviewer?: boolean }[] = [
    { title: 'Java 21 虚拟线程在批处理任务中的取舍', cat: 1, sub: 7, tags: ['Java', '架构设计', '工程实践'], author: 1, variant: 'ORANGE' },
    { title: '一次数据库慢查询的索引复盘', cat: 1, sub: 6, tags: ['故障排查', '工程实践'], author: 1, variant: 'DUSK' },
    { title: '生产环境线程池参数调优记录', cat: 1, sub: 6, tags: ['故障排查', '工程实践'], author: 3, variant: 'CYAN' },
    { title: '分布式锁选型：从数据库到协调服务', cat: 1, sub: 7, tags: ['架构设计', '工程实践'], author: 1, variant: 'ORANGE' },
    { title: '蓝绿发布与滚动发布的成本对比', cat: 1, sub: 8, tags: ['发布流程', '发布清单'], author: 3, variant: 'CYAN' },
    { title: '构建产物的可复现性实践', cat: 1, sub: 8, tags: ['发布流程', '自动化测试'], author: 3, variant: 'DUSK' },
    { title: '日志采样策略与存储成本控制', cat: 1, sub: 9, tags: ['可观测性', '效率工具'], author: 2, variant: 'ORANGE' },
    { title: '链路追踪中的采样偏差', cat: 1, sub: 9, tags: ['可观测性'], author: 2, variant: 'CYAN' },
    { title: '接口鉴权升级的平滑迁移方案', cat: 1, sub: 10, tags: ['安全', '架构设计'], author: 1, variant: 'DUSK' },
    { title: '依赖漏洞扫描如何接入流水线', cat: 1, sub: 10, tags: ['安全', '发布流程'], author: 3, variant: 'ORANGE' },
    { title: '服务端超时参数的分层设计', cat: 1, sub: 7, tags: ['架构设计', '工程实践'], author: 1, variant: 'CYAN' },
    { title: '缓存击穿与热点 Key 的排查手记', cat: 1, sub: 6, tags: ['故障排查', '可观测性'], author: 1, variant: 'DUSK' },
    { title: '设计令牌从设计稿到 CSS 变量的同步方案', cat: 2, sub: 12, tags: ['设计令牌', '设计系统'], author: 2, variant: 'CYAN' },
    { title: '组件库主题切换的工程实现', cat: 2, sub: 12, tags: ['设计令牌', '设计系统'], author: 2, variant: 'ORANGE' },
    { title: '深色主题下的阴影与层级表达', cat: 2, sub: 11, tags: ['深色模式', '设计系统'], author: 2, variant: 'DUSK' },
    { title: '表单可访问性检查清单', cat: 2, sub: 11, tags: ['无障碍', '设计系统'], author: 2, variant: 'ORANGE' },
    { title: '暗色界面的排版节奏与行高', cat: 2, sub: 11, tags: ['深色模式', '设计系统'], author: 2, variant: 'DUSK' },
    { title: '焦点样式：被忽视的键盘体验', cat: 2, sub: 11, tags: ['无障碍', '设计系统'], author: 2, variant: 'ORANGE' },
    { title: 'Figma 变量与设计令牌的映射', cat: 2, sub: 12, tags: ['设计令牌', '设计系统'], author: 2, variant: 'DUSK' },
    { title: '把代码检查收进 Git Hooks', cat: 3, sub: null, tags: ['效率工具', '自动化测试'], author: 3, variant: 'ORANGE' },
    { title: '命令行时间管理工具的选型', cat: 3, sub: null, tags: ['效率工具'], author: 3, variant: 'CYAN' },
    { title: '批量重命名与文本替换的脚本模板', cat: 3, sub: null, tags: ['效率工具'], author: 3, variant: 'DUSK' },
    { title: '本地开发环境的容器化提速', cat: 3, sub: null, tags: ['效率工具', '发布流程'], author: 3, variant: 'ORANGE' },
    { title: 'Markdown 写作流与片段库', cat: 3, sub: null, tags: ['效率工具'], author: 2, variant: 'CYAN' },
    { title: 'CI 缓存命中率的优化笔记', cat: 3, sub: null, tags: ['效率工具', '自动化测试'], author: 3, variant: 'DUSK' },
    { title: '单元测试的快速反馈闭环', cat: 4, sub: null, tags: ['自动化测试', '代码覆盖率'], author: 1, variant: 'ORANGE' },
    { title: '契约测试在前后端协作中的位置', cat: 4, sub: null, tags: ['自动化测试'], author: 1, variant: 'CYAN' },
    { title: '代码评审清单的演进', cat: 4, sub: null, tags: ['研发质量', '工程实践'].filter((t) => t !== '研发质量'), author: 1, variant: 'DUSK' },
    { title: '回归测试集的分层与裁剪', cat: 4, sub: null, tags: ['自动化测试'], author: 1, variant: 'ORANGE' },
    { title: '每周精选：值得一读的工程文章（一）', cat: 5, sub: null, tags: ['工程实践'], author: 1, variant: 'CYAN' },
    { title: '每周精选：值得一读的工程文章（二）', cat: 5, sub: null, tags: ['工程实践'], author: 1, variant: 'ORANGE' },
  ];

  let dayOffset = 30;
  generated.forEach((g, idx) => {
    dayOffset += 1; // 让生成文章发布时间早于示例文章
    add({
      title: g.title,
      slug: `post-${String(idx + 1).padStart(3, '0')}`,
      categoryId: g.cat,
      subCategoryId: g.sub,
      tags: g.tags,
      authorId: g.author,
      coverVariant: g.variant,
      publishedAt: isoDaysAgo(Math.min(dayOffset, 88), 9),
      viewCount: 300 + ((idx * 137) % 900),
      createdAt: isoDaysAgo(Math.min(dayOffset + 2, 90), 12),
      updatedAt: isoDaysAgo(Math.min(dayOffset, 88), 9),
    });
  });

  // 设计系统补 1 篇审核中
  add({
    title: '暗色模式下的图片与占位图处理',
    slug: 'dark-mode-image-placeholder',
    summary: '图片在深色背景上过亮、占位图闪烁，如何用封面变体与加载策略解决。',
    categoryId: 2,
    subCategoryId: 11,
    tags: ['深色模式', '设计系统'],
    authorId: 2,
    status: 'REVIEWING',
    coverVariant: 'DUSK',
    submittedAt: isoDaysAgo(1, 16, 0),
    createdAt: isoDaysAgo(2, 9, 0),
    updatedAt: isoDaysAgo(1, 16, 0),
  });
  // 工程实践补 1 篇草稿
  add({
    title: '多环境配置文件的组织方式',
    slug: 'multi-env-config-layout',
    summary: '本地、测试、预发、生产四套配置如何组织，避免把密钥写进仓库。',
    categoryId: 1,
    subCategoryId: 8,
    tags: ['发布流程', '效率工具'],
    authorId: 1,
    status: 'DRAFT',
    coverVariant: 'ORANGE',
    createdAt: isoDaysAgo(0, 8, 0),
    updatedAt: isoDaysAgo(0, 9, 10),
  });
  // 效率工具补 1 篇草稿
  add({
    title: '终端工作区的会话恢复脚本',
    slug: 'terminal-workspace-restore',
    summary: '把每天打开的窗口、目录与命令收成脚本，一条命令恢复工作现场。',
    categoryId: 3,
    subCategoryId: null,
    tags: ['效率工具'],
    authorId: 3,
    status: 'DRAFT',
    coverVariant: 'CYAN',
    createdAt: isoDaysAgo(1, 8, 0),
    updatedAt: isoDaysAgo(1, 12, 0),
  });
  // 每周精选补 2 篇草稿
  add({
    title: '每周精选：待整理的文章合集（三）',
    slug: 'weekly-picks-draft-3',
    categoryId: 5,
    tags: ['工程实践'],
    authorId: 1,
    status: 'DRAFT',
    coverVariant: 'DUSK',
    createdAt: isoDaysAgo(2, 8, 0),
    updatedAt: isoDaysAgo(2, 9, 0),
  });
  add({
    title: '每周精选：待整理的工具清单（四）',
    slug: 'weekly-picks-draft-4',
    categoryId: 5,
    tags: ['效率工具'],
    authorId: 1,
    status: 'DRAFT',
    coverVariant: 'ORANGE',
    createdAt: isoDaysAgo(3, 8, 0),
    updatedAt: isoDaysAgo(3, 9, 0),
  });

  return posts;
}

export function buildInitialState(): MockState {
  return {
    users: USERS.map((u) => ({ ...u })),
    topics: TOPICS.map((t) => ({ ...t, children: t.children.map((c) => ({ ...c })) })),
    posts: buildInitialPosts(),
    subscriptions: [],
    revokedTokens: new Set<string>(),
    nextPostId: 100,
    nextSubId: 1,
    nextTagId: 100,
    tags: TAG_NAMES.map((name, i) => ({ id: i + 1, name })),
  };
}

export function computeToc(contentMd: string): { id: string; text: string; level: number }[] {
  const toc: { id: string; text: string; level: number }[] = [];
  let inCode = false;
  let n = 0;
  for (const raw of contentMd.split('\n')) {
    const line = raw.trimEnd();
    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const m = line.match(/^(#{2,3})\s+(.+)$/);
    if (m) {
      n += 1;
      const text = m[2]
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*_`~]/g, '')
        .trim();
      toc.push({ id: `h-${n}`, text, level: m[1].length });
    }
  }
  return toc;
}

export function displayStatusOf(p: { status: PostStatus; publishedAt: string | null; publishAt: string | null }): DisplayStatus {
  if (p.status === 'DRAFT') return 'DRAFT';
  if (p.status === 'REVIEWING') return 'REVIEWING';
  if (p.status === 'PUBLISHED' && !p.publishedAt && p.publishAt) return 'SCHEDULED';
  return 'PUBLISHED';
}
