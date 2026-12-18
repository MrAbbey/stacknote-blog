# StackNote · 写给工程师的技术笔记

> 一个深色主题的技术博客网站 + 作者后台：**Next.js 15 + React 19 + Spring Boot 3.4 + MySQL 8**，覆盖公开阅读站、作者登录、文章管理、Markdown 编辑器与发布审核流程，桌面 / 平板 / 手机三端响应式。

StackNote 是一个从 0 到 1 完整落地的博客系统示例：公开站提供精选文章、专题分类、全文搜索与订阅；作者后台提供数据概览、文章管理与带自动保存的 Markdown 编辑器；后端实现 JWT 认证、文章状态流转（草稿 → 审核中 → 已发布 / 定时发布）、图片上传与 CSV 导出，并内置一套与界面一致的演示种子数据。

---

## 📸 产品截图

> 截图来自实际运行的应用（干净种子数据，`1440×900` 桌面视口 / `390×844` 移动视口）。

| | |
|:--:|:--:|
| <img src="docs/screenshots/01-home-desktop.png" width="420" alt="首页" /> | <img src="docs/screenshots/02-post-detail-desktop.png" width="420" alt="文章详情" /> |
| **首页** · 精选大卡、最新文章与分类筛选、作者 / 热门标签 / 订阅侧栏 | **文章详情** · Markdown 正文、代码高亮与复制、提示块、目录与相关文章 |
| <img src="docs/screenshots/03-topic-desktop.png" width="420" alt="专题页" /> | <img src="docs/screenshots/04-search-desktop.png" width="420" alt="搜索" /> |
| **专题页** · 专题介绍、子分类筛选、分页与全部专题侧栏 | **搜索** · 关键词高亮、结果统计与用时、热门搜索、相关搜索 |
| <img src="docs/screenshots/05-login-desktop.png" width="420" alt="登录页" /> | <img src="docs/screenshots/06-admin-dashboard-desktop.png" width="420" alt="工作台概览" /> |
| **登录页** · 品牌区 + 登录卡片（记住我 / 占位入口） | **工作台概览** · 指标卡、ECharts 阅读趋势、分类分布、最近动态、快捷入口 |
| <img src="docs/screenshots/07-admin-posts-desktop.png" width="420" alt="文章管理" /> | <img src="docs/screenshots/08-admin-editor-desktop.png" width="420" alt="文章编辑器" /> |
| **文章管理** · 状态统计、筛选 / 搜索 / 分页、导出、更多操作 | **文章编辑器** · Markdown 工具栏、自动保存、预览 / 存草稿 / 发布与发布设置 |
| <img src="docs/screenshots/09-home-mobile.png" width="210" alt="移动端首页" /> | <img src="docs/screenshots/10-admin-dashboard-mobile.png" width="210" alt="移动端工作台" /> |
| **移动端首页（390）** · 顶栏抽屉、封面、卡片列表与侧栏卡片顺排 | **移动端工作台（390）** · 顶部栏 + 底部 Tab 栏、2×2 指标卡与图表 |

---

## ✨ 功能特性

### 公开站（无需登录）
- **首页**：本周精选大卡、最新文章列表、一级专题筛选 chips（原地筛选并同步 URL `?topic=&page=`，3 篇/页分页）、右侧栏作者卡片、热门标签、订阅更新表单。
- **文章详情**：面包屑、分类 / 子分类、阅读时长；Markdown 渲染（GFM、代码高亮、语言标签与复制按钮、GitHub Alert 提示块「踩坑提示 / 建议 / 提示」、列表、表格、图片）；右侧目录 TOC 与滚动联动（平板为折叠条「目录 · N 个章节」，手机为目录面板入口）；「分享这篇 · 复制文章链接」；标签、作者卡、上一篇 / 下一篇、相关文章。服务端按 `published_at` 等规则渲染，未发布 / 私密 / 不存在统一 404。
- **专题页**：专题头（标题、描述、文章数、更新时间）、子分类 chips、文章列表与分页（5 篇/页）、全部专题侧栏、订阅专题。
- **搜索**：结果统计与后端查询耗时、标题 / 摘要关键词高亮（`<mark>`）、相关搜索 chips、热门搜索 Top5；无结果与空关键词均有完整空态与推荐入口。
- **订阅**：订阅更新（`UPDATE`）/ 订阅专题（`TOPIC`）/ 订阅每周精选（`WEEKLY`），邮箱校验，重复订阅幂等提示「该邮箱已订阅」。**仅入库不实际发送邮件**。
- **响应式**：桌面（基准 1440）、平板（基准 1024）、手机（基准 390）三端独立布局策略。

### 认证与权限
- 邮箱 + 密码登录，JWT（`Authorization: Bearer`）无状态鉴权；支持「记住我」30 天 / 默认 24 小时。
- 前端将令牌写入 `sn_token` Cookie 供 `middleware.ts` 路由守卫，所有请求携带 Bearer；令牌类 401 自动清理令牌并跳转 `/login?redirect=<当前路径>`。
- 角色：`ADMIN`（作者 + 审核 / 发布权）与 `AUTHOR`（普通作者，发布需提交审核）；数据权限为「作者本人或管理员」。
- 登出调用 `/api/auth/logout` 并将令牌 `jti` 加入黑名单。

### 作者后台（需登录）
- **工作台概览**：4 个指标卡（总阅读 / 新增订阅 / 本月发布 / 平均阅读时长，含环比与目标）、近 30 天阅读趋势 ECharts 柱状图、分类分布条形占比、最近动态（文章动态 + 订阅聚合）、快捷入口。
- **文章管理**：统计卡（全部 / 已发布 / 草稿 / 审核中，另含定时发布派生状态）、关键词搜索、状态 / 分类筛选、分页、CSV 导出（UTF-8 BOM、17 列，按当前筛选导出全部匹配行）；「更多」操作：查看公开页、撤回审核、撤回发布、删除（物理删除，带确认）。
- **文章编辑器**：标题、摘要（60 字软提示）、Markdown 工具栏（加粗 / 斜体 / H2 / 引用 / 代码 / 链接 / 图片上传 / 列表）、正文编辑区、字数与预计阅读时长；分类（一级专题必选）+ 子分类（选填，随专题联动）；标签自由输入并可从热门标签联想（最多 5 个）；可见性（公开 / 私密）；定时发布；封面上传；SEO 摘要；URL Slug（冲突字段级提示「Slug 已存在」）；**3 秒防抖自动保存 + 30 秒兜底**（首次自动保存自动创建草稿并改写地址）；预览弹窗；存草稿；发布确认；有未保存修改时返回会弹确认（取消 / 放弃修改并离开 / 保存草稿并离开）。
- **状态流转**：`DRAFT → REVIEWING → PUBLISHED`。`AUTHOR` 发布进入「审核中」；`ADMIN` 发布直接上线或按未来 `publish_at` 进入「定时发布」（后端 `PublishScheduler` 到点上线）；支持撤回审核、撤回发布。
- **三端导航**：桌面左侧栏；平板图标窄栏；手机顶部栏 + 底部 Tab 栏（工作台 / 文章 / 新建 / 我的）。

### 占位与演示数据
- **首期不做页面**：归档、关于、隐私政策、服务条款、忘记密码、后台草稿箱 / 分类标签 / 数据统计 / 设置均保留入口并跳转统一的 `ComingSoon` 占位页（可返回，不 404）。
- **能力占位**：企业微信登录、申请成为作者、关注作者、微信公众号 / RSS 订阅 / 联系我们点击统一提示「该功能暂未开放」。
- **演示数据**（后端首次启动、空库时自动写入）：3 个演示账号、5 个一级专题 + 7 个子分类、22 个标签、48 篇文章（39 已发布 / 6 草稿 / 3 审核中，含 12 篇精写内容）、约 2,455 条订阅、近 30 天阅读统计、最近动态与搜索热词，以及 Java2D 生成的种子头像与正文配图。

---

## 🏗 技术架构

### 技术栈

| 层 | 选型 |
|---|---|
| 前端 | Next.js 15（App Router / RSC）+ React 19 + TypeScript 5 + Tailwind CSS 3.4 + ECharts 5 + react-markdown + remark-gfm + rehype-highlight；生产构建含 Mock 切换层（`src/mocks/`） |
| 后端 | Java 21 + Spring Boot 3.4.1 + Spring Security + JWT（HS256）+ Spring Data JPA + Flyway + MySQL 8 + springdoc-openapi + Caffeine |
| 存储 | MySQL 8（`abbey_blog`，utf8mb4）；本地图片存储 `backend/uploads/`，经 `/api/files/**` 静态访问 |
| 联调方式 | 浏览器同源访问 `/api/*`，由 Next.js `rewrites` 代理到 `http://localhost:8080/api/*`（无跨域问题） |

### 架构图

```mermaid
flowchart LR
    U[浏览器 Browser] -->|HTTP :3000| N[Next.js 15 前端\nApp Router · SSR / RSC]
    N -->|rewrites /api/* 代理| B[Spring Boot 3.4 后端\n:8080 /api]

    subgraph Backend[Spring Boot 应用]
        S[Spring Security\nJWT Filter · 路由鉴权] --> C[Controller 层]
        C --> SV[Service 层\n业务规则 · 事务]
        SV --> R[Repository 层\nSpring Data JPA]
        SCH[PublishScheduler\n每 30s 定时发布] --> SV
    end

    B --> S
    R --> DB[(MySQL 8\nabbey_blog)]
    SV --> FS[(本地文件存储\nbackend/uploads)]
    FS -->|GET /api/files/**| N
```

- 公开站页面由 Next.js Server Component 直接请求后端（首页聚合接口 `/api/public/home`、详情 `/api/public/posts/{slug}`、专题、搜索），后台页面在客户端携带 Bearer 令牌调用 `/api/admin/**`。
- 后端统一响应包装 `{ code, message, data, timestamp }`，分页结构 `{ items, page, size, total, totalPages, hasNext }`，错误码见后端设计文档 §4.7。

### 目录结构

```text
stacknote-blog/
├── frontend/                     # Next.js 15 前端工程
│   ├── src/app/
│   │   ├── (site)/               # 公开站：首页 / 文章详情 / 专题 / 搜索 / 占位页
│   │   ├── (auth)/               # 登录页 / 忘记密码占位
│   │   ├── admin/                # 作者后台：工作台 / 文章管理 / 编辑器 / 占位页
│   │   ├── layout.tsx            # 根布局与元数据
│   │   └── globals.css           # Tailwind 指令、设计 token、代码高亮主题
│   ├── src/components/           # layout / ui / post / post-detail / admin / editor / auth / common
│   ├── src/lib/                  # API 封装（解包与错误归一）、认证、格式化、Markdown 插件
│   ├── src/mocks/                # 按后端契约实现的 Mock 数据与 handlers
│   ├── src/types/                # 与后端 DTO 对齐的 TypeScript 类型
│   ├── next.config.ts            # /api/* rewrites 代理、图片配置
│   ├── tailwind.config.ts        # 颜色 / 字体 / 字号 / 圆角 / 断点 token
│   └── .env.example
├── backend/                      # Spring Boot 3.4 后端工程
│   ├── src/main/java/com/stacknote/blog/
│   │   ├── controller/ service/ repository/ domain/ dto/ config/ security/ common/ scheduler/ seed/
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-local.example.yml   # 本地配置模板（占位符）
│   │   └── db/migration/V1__init_schema.sql
│   ├── uploads/                  # 运行时图片存储（不提交）
│   └── pom.xml
├── docs/screenshots/             # README 产品截图
├── 交付物/                        # 项目简报、设计文档、自测文档、测试报告
├── .gitignore                    # 敏感配置 / 构建产物 / 依赖忽略规则
└── README.md
```

---

## 🚀 快速开始

### 环境要求

| 工具 | 版本 |
|---|---|
| Node.js | 20+（推荐 22） |
| npm | 10+ |
| JDK | 21 |
| Maven | 3.8+（或直接运行已构建的 jar） |
| MySQL | 8.x（utf8mb4，时区 Asia/Shanghai） |

### 1. 准备数据库

```sql
CREATE DATABASE abbey_blog DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

> 表结构由 Flyway 在后端首次启动时自动创建，演示数据由 `local` profile 下的 `DemoDataSeeder` 在空库时自动写入（幂等）。

### 2. 配置并启动后端（端口 8080）

```powershell
cd backend

# 复制配置模板为本地配置（application-local.yml 已被 .gitignore 忽略，不会被提交）
Copy-Item src\main\resources\application-local.example.yml src\main\resources\application-local.yml
# 编辑 application-local.yml，填入你自己的数据库连接与随机 JWT 密钥，例如：
#   url: jdbc:mysql://127.0.0.1:3306/abbey_blog?useUnicode=true&characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=GMT%2B8
#   username: <your-db-username>
#   password: <your-db-password>
#   stacknote.security.jwt.secret: <generate-a-random-secret-at-least-32-bytes>   # 可用 openssl rand -base64 48

# 启动（二选一）
mvn spring-boot:run
# 或先打包再运行
mvn -q -DskipTests package
java -jar target\stacknote-backend-1.0.0.jar
```

- 也可以不创建 `application-local.yml`，改用环境变量覆盖：`DB_URL`、`DB_USERNAME`、`DB_PASSWORD`、`JWT_SECRET`、`UPLOAD_DIR`。
- 验证接口：`http://localhost:8080/api/public/site`
- Swagger UI：`http://localhost:8080/api/swagger-ui.html` · OpenAPI JSON：`http://localhost:8080/api/v3/api-docs`

### 3. 配置并启动前端（端口 3000）

```powershell
cd frontend
npm install

# 可选：按需复制环境变量模板（默认值即可本地运行）
Copy-Item .env.example .env.local

npm run dev                 # 开发模式 http://localhost:3000（/api/* 代理到 localhost:8080/api/*）
# 或生产构建
npm run build && npm run start

# 可选：后端未启动时使用内置 Mock 模式
npm run dev:mock            # NEXT_PUBLIC_API_MODE=mock
```

环境变量（见 `frontend/.env.example`）：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_API_BASE` | `/api` | 浏览器端接口前缀（同源） |
| `API_PROXY_TARGET` | `http://localhost:8080` | 后端源地址（rewrites 与服务端组件使用） |
| `NEXT_PUBLIC_API_MODE` | `real` | `real` 真实后端 / `mock` 本地 Mock 数据 |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | canonical / sitemap / OpenGraph 用 |

### 4. 访问

| 地址 | 说明 |
|---|---|
| `http://localhost:3000` | StackNote 公开站 |
| `http://localhost:3000/login` | 作者登录（登录后进入 `http://localhost:3000/admin`） |
| `http://localhost:8080/api/swagger-ui.html` | 后端 API 文档 |

### 5. Docker Compose 一键部署（服务器 / 容器环境）

仓库已内置 `docker-compose.yml` 与前后端多阶段 `Dockerfile`，一条命令即可启动 **MySQL 8 + 后端 + 前端** 三个容器：

```bash
# 1. 准备环境变量（.env 已被 .gitignore 忽略，不会提交）
cp .env.example .env
# 编辑 .env：必填 MYSQL_PASSWORD、MYSQL_ROOT_PASSWORD、JWT_SECRET（至少 32 字节随机串），
#           并按服务器地址修改 SITE_URL（如 http://<服务器IP>:3000）

# 2. 构建并启动（首次会拉取基础镜像、构建前后端镜像）
docker compose up -d --build

# 3. 查看状态与日志
docker compose ps
docker compose logs -f backend
```

| 项 | 说明 |
|---|---|
| 访问入口 | 前端 `http://<服务器IP>:3000`（公开站 + 作者后台）；后端 `http://<服务器IP>:8080/api`（Swagger：`/api/swagger-ui.html`） |
| 数据库 | `mysql:8.0`，仅容器网络内可访问，**不向宿主机暴露 3306**；表结构由 Flyway 自动创建 |
| 持久化 | named volume：`mysql-data`（数据库）、`uploads-data`（`/app/uploads` 上传与种子图片）；`docker compose down` 不会删除数据 |
| 演示数据 | 空库首次启动且 `STACKNOTE_SEED_ENABLED=true` 时由种子器写入；已有用户会跳过（幂等） |
| 敏感配置 | 全部经服务器本地 `.env` 注入，镜像内不包含 `application-local.yml` 或任何密钥 |
| 小内存服务器 | 1.7G 内存环境默认 `MYSQL_INNODB_BUFFER_POOL_SIZE=128M`、`JAVA_OPTS=-Xms128m -Xmx320m -XX:MaxMetaspaceSize=160m`；可按需调整 `docker-compose.yml` 中的 `mem_limit` / `JAVA_OPTS` |
| 镜像源 | 国内服务器可在 `.env` 设 `NPM_REGISTRY=https://registry.npmmirror.com`，并给 Docker 配置镜像加速 |

---

## 👤 演示账号

| 显示名 | 邮箱 | 密码 | 角色 | 说明 |
|---|---|---|---|---|
| 陈默 | `you@stacknote.dev` | `StackNote@2026` | `ADMIN` | 主演示账号：可写文章、审核发布、定时发布 |
| 林知夏 | `lin@stacknote.dev` | `StackNote@2026` | `AUTHOR` | 普通作者：发布后进入「审核中」 |
| 周野 | `zhou@stacknote.dev` | `StackNote@2026` | `AUTHOR` | 普通作者 |

> 以上账号/密码仅由本地种子数据生成，**仅供本地演示环境使用**，请勿用于生产环境。

---

## 📚 文档索引

| 文档 | 路径 |
|---|---|
| 项目简报 | [交付物/项目简报.md](交付物/项目简报.md) |
| 产品决策与契约裁决 | [交付物/设计文档/产品决策与契约裁决.md](交付物/设计文档/产品决策与契约裁决.md) |
| 前端设计文档 | [交付物/设计文档/前端设计文档.md](交付物/设计文档/前端设计文档.md) |
| 后端设计文档（含 REST API 契约） | [交付物/设计文档/后端设计文档.md](交付物/设计文档/后端设计文档.md) |
| 测试方案与用例设计 | [交付物/设计文档/测试方案与用例设计.md](交付物/设计文档/测试方案与用例设计.md) |
| 前端自测文档 | [交付物/自测文档/前端自测文档.md](交付物/自测文档/前端自测文档.md) |
| 后端自测文档 | [交付物/自测文档/后端自测文档.md](交付物/自测文档/后端自测文档.md) |
| 测试报告 | [交付物/测试报告/测试报告.md](交付物/测试报告/测试报告.md) |

---

## ⚠️ 已知限制

- **首期范围**：归档、关于、草稿箱、分类标签、数据统计、设置等页面为 `ComingSoon` 占位；企业微信登录、申请成为作者、关注作者、微信公众号 / RSS / 联系我们为占位提示；订阅仅入库，不实际发送邮件；文章不支持「设为精选」的后台编辑（仅种子数据配置）。
- **单实例内存组件**：阅读量 1 小时去重缓存、登出令牌黑名单、自动保存动态节流均基于 Caffeine 本地内存，服务重启即清空；多实例部署需替换为共享存储（如 Redis）。首期无刷新令牌，令牌过期后需重新登录。
- **定时发布**：`PublishScheduler` 每 30 秒扫描一次到期文章；公开查询同时以 `published_at <= NOW()` 兜底，因此不会提前曝光，但上线时间最多可能有约 30 秒延迟。
- **种子数据**：日期以首次启动当天为基准相对生成（近 30 天趋势、本月发布等）；如需恢复初始状态，可清空业务表并重启后端（见后端 README / 自测文档）。
- **本地资源与字体**：图片保存在 `backend/uploads/`（不提交）并通过 `/api/files/**` 访问，无封面时按 `coverVariant` 渲染几何占位；前端字体通过 Google Fonts 加载 Noto Sans SC / Inter / JetBrains Mono，离线时自动回退系统字体。
- **Markdown**：支持 GFM 与 GitHub 风格 Alert 提示块（`[!TIP]` / `[!WARNING]` / `[!NOTE]` 等），暂不支持数学公式、Mermaid 等扩展。

---

*StackNote · 写给工程师的技术笔记*
