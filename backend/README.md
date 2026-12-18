# StackNote 博客后端（stacknote-backend）

StackNote 博客网站后端服务：Java 21 + Spring Boot 3.4.1 + Spring Security + JWT + Spring Data JPA + Flyway + MySQL 8 + springdoc-openapi。
接口契约以 `../交付物/设计文档/后端设计文档.md` 第 4 章为准。

## 1. 环境要求

| 项 | 要求 |
|---|---|
| JDK | 21（本机位于 `D:\software\Java\jdk-21`，**系统默认 `java` 为 17，启动前需切换 `JAVA_HOME`**） |
| Maven | 3.8+（本机 3.8.8） |
| MySQL | 8.x，库 `abbey_blog`，字符集 `utf8mb4`，时区 `Asia/Shanghai` |
| 端口 | 后端 `8080`（接口统一前缀 `/api`）；前端 `localhost:3000` |

## 2. 本地配置（敏感信息不入库）

仓库只提交 `src/main/resources/application.yml` 与模板 `application-local.example.yml`。
真实的数据库连接与 JWT 密钥写在 `src/main/resources/application-local.yml`（已被 `.gitignore` 忽略，请勿提交）。

首次准备：

```powershell
Copy-Item src\main\resources\application-local.example.yml src\main\resources\application-local.yml
# 编辑 application-local.yml，填入本地数据库连接（url/username/password）与随机 JWT secret（≥32 字节）
```

`application.yml` 默认激活 `local` profile（`SPRING_PROFILES_ACTIVE` 可覆盖），也支持环境变量覆盖：`DB_URL`、`DB_USERNAME`、`DB_PASSWORD`、`JWT_SECRET`、`UPLOAD_DIR`。

## 3. 启动

```powershell
# 1) 切换 JDK 21
$env:JAVA_HOME = 'D:\software\Java\jdk-21'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

# 2) 启动（方式一：Maven）
cd C:\Users\FG\orca\projects\abbey-blog\backend
mvn spring-boot:run

# 或（方式二：打 jar 后运行）
mvn -q -DskipTests package
java -jar target\stacknote-backend-1.0.0.jar
```

首次启动会自动：
1. Flyway 执行 `db/migration/V1__init_schema.sql` 建 9 张表；
2. `local` profile 下 `DemoDataSeeder` 检测到 `users` 表为空时写入演示数据（3 个账号、12 条分类、22 个标签、48 篇文章、2455 条订阅、60 天阅读统计、动态、搜索词、Java2D 种子图片到 `uploads/seed/`）。已有数据时自动跳过（幂等）。

验证地址：
- 站点接口：`http://localhost:8080/api/public/site`
- Swagger UI：`http://localhost:8080/api/swagger-ui.html`
- OpenAPI JSON：`http://localhost:8080/api/v3/api-docs`

## 4. 演示账号

| 显示名 | 邮箱 | 密码 | 角色 | 说明 |
|---|---|---|---|---|
| 陈默 | `you@stacknote.dev` | `StackNote@2026` | `ADMIN` | 主演示账号：可写文章、审核发布、定时发布 |
| 林知夏 | `lin@stacknote.dev` | `StackNote@2026` | `AUTHOR` | 普通作者：点发布进入「审核中」 |
| 周野 | `zhou@stacknote.dev` | `StackNote@2026` | `AUTHOR` | 普通作者 |

> 以上仅为本地演示账号，请勿用于生产环境。

## 5. 常用接口示例

```bash
# 公开站
curl http://localhost:8080/api/public/home
curl "http://localhost:8080/api/public/posts?page=1&size=6&topicSlug=engineering"
curl http://localhost:8080/api/public/posts/jsch-ssh-negotiation-failure
curl http://localhost:8080/api/public/topics/engineering
curl "http://localhost:8080/api/public/tags/hot?limit=10"
curl "http://localhost:8080/api/public/search?q=%E5%AF%B9%E6%AF%94%E5%BA%A6&page=1&size=10"
curl -X POST http://localhost:8080/api/public/subscriptions -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","type":"UPDATE"}'

# 登录（取 token）
curl -X POST http://localhost:8080/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"you@stacknote.dev","password":"StackNote@2026","rememberMe":true}'

# 后台（带 Bearer 令牌）
TOKEN=<上一步返回的 token>
curl http://localhost:8080/api/admin/dashboard/overview -H "Authorization: Bearer $TOKEN"
curl http://localhost:8080/api/admin/posts/stats -H "Authorization: Bearer $TOKEN"
curl "http://localhost:8080/api/admin/posts?page=1&size=10&status=DRAFT" -H "Authorization: Bearer $TOKEN"
curl -X POST http://localhost:8080/api/admin/posts -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{}'
curl -X PATCH "http://localhost:8080/api/admin/posts/49?mode=AUTOSAVE" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Hello Post","contentMd":"## 小节\n\n正文"}'
curl -X POST http://localhost:8080/api/admin/posts/49/publish -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{}'
curl -OJ "http://localhost:8080/api/admin/posts/export?status=PUBLISHED" -H "Authorization: Bearer $TOKEN"
curl -X POST "http://localhost:8080/api/admin/uploads/images?scene=cover" -H "Authorization: Bearer $TOKEN" -F "file=@cover.png"
```

## 6. 清库重建演示数据

演示数据以「库中是否存在用户」为幂等判断，清空业务表后重启即可完整重建（仅限本地开发库）：

```sql
USE abbey_blog;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS post_tags, post_daily_stats, post_activities, subscriptions,
  posts, categories, tags, search_keywords, users, flyway_schema_history;
SET FOREIGN_KEY_CHECKS = 1;
```

```powershell
Remove-Item -Recurse -Force .\uploads   # 可选：清理上传文件与种子图片
# 重新启动服务：Flyway 建表 + DemoDataSeeder 重新写入演示数据
```

种子数据以执行当天为基准生成相对日期（30 天阅读趋势、本月发布、最近动态等），关键数值：
- 文章 48 篇：已发布 39 / 草稿 6 / 审核中 3；公开可见 39 篇；`SUM(view_count)=128,400`
- 已发布文章预计阅读时长均值 8.2 分钟（合计 320 分钟）；本月发布 6 篇（目标 8，完成 75%）
- 订阅 2,455 条（近 30 天 1,284 / 前 30 天 1,171，环比 +9.6%）
- 一级专题 5 个 + 子分类 7 个 = 12；标签 22 个
- 阅读总量本月 vs 上月同期 ≈ +18.2%（`post_daily_stats` 覆盖近 60 天）

## 7. 目录结构

```
backend/
├── pom.xml
├── .gitignore
├── uploads/                          # 运行时生成（gitignore）：{yyyy}/{MM}/{uuid}.{ext} 与 seed/
└── src/main/
    ├── java/com/stacknote/blog/
    │   ├── StackNoteApplication.java
    │   ├── config/                   # Security、OpenAPI、各 @ConfigurationProperties
    │   ├── common/                   # ApiResponse、PageResult、ErrorCode、全局异常、工具类
    │   ├── security/                 # JWT 生成/校验、过滤器、黑名单、401/403 JSON 处理器
    │   ├── domain/(entity,enums)     # 实体与枚举
    │   ├── repository/               # Spring Data JPA + Specification
    │   ├── dto/(request,response)
    │   ├── service/                  # 业务逻辑
    │   ├── controller/               # REST 控制器
    │   ├── scheduler/                # PublishScheduler 定时发布
    │   └── seed/                     # DemoDataSeeder、SeedContentFactory、SeedImageGenerator
    └── resources/
        ├── application.yml
        ├── application-local.example.yml
        └── db/migration/V1__init_schema.sql
```

## 8. 说明

- 上传目录 `stacknote.upload.dir` 默认 `./uploads`（相对启动工作目录）；图片访问 URL 为 `/api/files/**`。
- 定时发布：`PublishScheduler` 每 30 秒扫描到点的定时文章写入 `published_at`；公开接口始终校验 `published_at IS NOT NULL AND published_at <= NOW()`。
- 登录令牌默认 24 小时，`rememberMe=true` 为 30 天；登出将 `jti` 加入内存黑名单（单实例、重启清空）。
- 接口错误响应统一为 `{ code, message, data, timestamp }`，错误码见设计文档 §4.7。

## 9. 容器部署（Docker）

`Dockerfile` 为多阶段构建（`maven:3.9-eclipse-temurin-21` 构建 → `eclipse-temurin:21-jre` 运行），构建上下文为 `backend/`；`.dockerignore` 已排除 `target/`、`uploads/`、`application-local.yml` 等，镜像内不含任何本地凭据。

```bash
docker build -t stacknote-backend:1.0.0 ./backend
```

容器运行时**不依赖 `application-local.yml`**，全部配置通过环境变量注入（与 `application.yml` 中的占位符一一对应，支持 Spring relaxed binding）：

| 环境变量 | 是否必填 | 说明 |
|---|---|---|
| `DB_URL` | 必填 | 如 `jdbc:mysql://mysql:3306/abbey_blog?useUnicode=true&characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=GMT%2B8` |
| `DB_USERNAME` | 必填 | 数据库用户名 |
| `DB_PASSWORD` | 必填 | 数据库密码（只放 compose / secret，不进镜像） |
| `JWT_SECRET` | 必填 | 至少 32 字节随机字符串（`openssl rand -base64 48`），重启须保持一致 |
| `UPLOAD_DIR` | 可选 | 镜像默认 `/app/uploads`；compose 将持久化 volume 挂载到该目录 |
| `STACKNOTE_SEED_ENABLED` | 可选 | `true` 时启用演示数据种子（空库首次启动写入，已有用户自动跳过）；默认 `false` |
| `SPRING_PROFILES_ACTIVE` | 可选 | 建议 `docker`（镜像内无 `application-docker.yml`，仅使用 `application.yml` 占位符）；不设置走默认 `local` 亦可 |
| `STACKNOTE_CORS_ALLOWED_ORIGINS` | 可选 | 允许的跨域来源，多个用英文逗号分隔；默认 `http://localhost:3000` |
| `SERVER_PORT` | 可选 | 默认 `8080` |
| `JAVA_OPTS` | 可选 | 默认 `-Xms128m -Xmx384m -XX:MaxMetaspaceSize=192m`，compose 可按内存调整 |

注意：
- 容器以非 root 用户 `stacknote`（uid/gid 1001）运行，`/app/uploads` 已归属该用户；若使用宿主机 bind mount，请确保目录对 uid 1001 可写。
- 镜像构建时尝试安装 `fontconfig` + `fonts-wqy-zenhei` 供 Java2D 生成种子图片；若构建环境 apt 不可达会打印 WARN 并继续，服务可正常启动（`SeedImageGenerator` 已逐张容错）。

