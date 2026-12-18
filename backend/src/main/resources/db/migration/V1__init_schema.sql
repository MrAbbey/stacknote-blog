-- ============================================================
-- StackNote 博客 · 初始化表结构（V1）
-- 字符集 utf8mb4 / InnoDB / 时区 Asia/Shanghai
-- ============================================================

-- 1) 用户（作者/后台账号）
CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    email         VARCHAR(120) NOT NULL,
    password_hash VARCHAR(60)  NOT NULL,
    display_name  VARCHAR(60)  NOT NULL,
    avatar_url    VARCHAR(500) NULL,
    title         VARCHAR(100) NULL,
    bio           VARCHAR(500) NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'AUTHOR',
    enabled       TINYINT(1)   NOT NULL DEFAULT 1,
    last_login_at DATETIME(3)  NULL,
    created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 2) 分类：两级结构，parent_id IS NULL 为一级专题，非空为子分类
CREATE TABLE categories (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    slug         VARCHAR(80)  NOT NULL,
    name         VARCHAR(60)  NOT NULL,
    description  VARCHAR(500) NULL,
    parent_id    BIGINT       NULL,
    accent_color VARCHAR(20)  NULL,
    sort_order   INT          NOT NULL DEFAULT 0,
    created_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uk_categories_slug (slug),
    KEY idx_categories_parent (parent_id, sort_order),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 3) 标签
CREATE TABLE tags (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    name       VARCHAR(40) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uk_tags_name (name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 4) 文章
CREATE TABLE posts (
    id                   BIGINT       NOT NULL AUTO_INCREMENT,
    author_id            BIGINT       NOT NULL,
    title                VARCHAR(200) NOT NULL DEFAULT '',
    slug                 VARCHAR(200) NULL,
    summary              VARCHAR(300) NULL,
    content_md           MEDIUMTEXT   NOT NULL,
    category_id          BIGINT       NULL,
    sub_category_id      BIGINT       NULL,
    status               VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    visibility           VARCHAR(20)  NOT NULL DEFAULT 'PUBLIC',
    cover_image_url      VARCHAR(500) NULL,
    cover_variant        VARCHAR(20)  NOT NULL DEFAULT 'ORANGE',
    is_featured          TINYINT(1)   NOT NULL DEFAULT 0,
    seo_description      VARCHAR(300) NULL,
    publish_at           DATETIME(3)  NULL,
    published_at         DATETIME(3)  NULL,
    submitted_at         DATETIME(3)  NULL,
    word_count           INT          NOT NULL DEFAULT 0,
    reading_time_minutes INT          NOT NULL DEFAULT 1,
    view_count           BIGINT       NOT NULL DEFAULT 0,
    created_at           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uk_posts_slug (slug),
    KEY idx_posts_public (status, visibility, published_at),
    KEY idx_posts_category (category_id, status, published_at),
    KEY idx_posts_sub_category (sub_category_id),
    KEY idx_posts_author (author_id, updated_at),
    KEY idx_posts_featured (is_featured, status, published_at),
    KEY idx_posts_updated (updated_at),
    CONSTRAINT fk_posts_author FOREIGN KEY (author_id) REFERENCES users (id),
    CONSTRAINT fk_posts_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT fk_posts_sub_category FOREIGN KEY (sub_category_id) REFERENCES categories (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 5) 文章-标签
CREATE TABLE post_tags (
    post_id BIGINT NOT NULL,
    tag_id  BIGINT NOT NULL,
    PRIMARY KEY (post_id, tag_id),
    KEY idx_post_tags_tag (tag_id),
    CONSTRAINT fk_post_tags_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
    CONSTRAINT fk_post_tags_tag FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 6) 订阅记录
CREATE TABLE subscriptions (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    email          VARCHAR(120) NOT NULL,
    type           VARCHAR(20)  NOT NULL,
    category_id    BIGINT       NULL,
    category_scope BIGINT GENERATED ALWAYS AS (COALESCE(category_id, 0)) STORED,
    created_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uk_sub_scope (email, type, category_scope),
    KEY idx_sub_created (created_at),
    KEY idx_sub_category (category_id),
    CONSTRAINT fk_sub_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 7) 文章每日阅读统计
CREATE TABLE post_daily_stats (
    id         BIGINT NOT NULL AUTO_INCREMENT,
    post_id    BIGINT NOT NULL,
    stat_date  DATE   NOT NULL,
    view_count INT    NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_pds_post_date (post_id, stat_date),
    KEY idx_pds_date (stat_date),
    CONSTRAINT fk_pds_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 8) 文章操作动态
CREATE TABLE post_activities (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    user_id     BIGINT       NULL,
    post_id     BIGINT       NULL,
    post_title  VARCHAR(200) NULL,
    type        VARCHAR(30)  NOT NULL,
    message     VARCHAR(300) NOT NULL,
    badge       VARCHAR(20)  NOT NULL,
    badge_tone  VARCHAR(20)  NOT NULL,
    occurred_at DATETIME(3)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_act_occurred (occurred_at),
    KEY idx_act_post (post_id),
    CONSTRAINT fk_act_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_act_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 9) 搜索词与搜索次数
CREATE TABLE search_keywords (
    id           BIGINT      NOT NULL AUTO_INCREMENT,
    keyword      VARCHAR(60) NOT NULL,
    search_count BIGINT      NOT NULL DEFAULT 0,
    created_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uk_search_keywords_keyword (keyword),
    KEY idx_sk_count (search_count)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
