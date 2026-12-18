package com.stacknote.blog.seed;

import com.stacknote.blog.common.util.MarkdownUtils;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.SubscriptionType;
import com.stacknote.blog.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * 演示数据种子器：仅当 stacknote.seed.enabled=true 且 users 表为空时执行（幂等）。
 * 数据规格见《后端设计文档》§7。
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "stacknote.seed", name = "enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    public static final String DEMO_PASSWORD = "StackNote@2026";

    private static final int LAST_30_SUBS = 1284;
    private static final int PREV_30_SUBS = 1171;
    private static final long TRAFFIC_RANDOM_SEED = 20261217L;

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService fileStorageService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Integer userCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        if (userCount != null && userCount > 0) {
            log.info("演示数据已存在（users={}），跳过种子写入", userCount);
            return;
        }
        long start = System.currentTimeMillis();
        LocalDateTime now = TimeUtils.nowLocal();
        log.info("开始写入演示数据 ...");

        SeedImageGenerator.generateAll(fileStorageService.getRoot().resolve("seed"));
        seedUsers(now);
        seedCategories(now);
        seedTags(now);
        List<SeedContentFactory.SeedPost> posts = seedPosts(now);
        seedSubscriptions(now);
        seedDailyStats(now, posts);
        seedActivities(now, posts);
        seedSearchKeywords(now);

        log.info("演示数据写入完成，耗时 {} ms", System.currentTimeMillis() - start);
    }

    // ==================== 用户 ====================

    private void seedUsers(LocalDateTime now) {
        String hash = passwordEncoder.encode(DEMO_PASSWORD);
        String sql = "INSERT INTO users (id, email, password_hash, display_name, avatar_url, title, bio, role, enabled, created_at, updated_at) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        jdbcTemplate.batchUpdate(sql, List.of(
                new Object[]{1L, "you@stacknote.dev", hash, "陈默", "/api/files/seed/avatar-chenmo.png", "高级工程师",
                        "记录生产环境里那些不会写进文档的坑，每月两篇长文。", "ADMIN", 1, now, now},
                new Object[]{2L, "lin@stacknote.dev", hash, "林知夏", "/api/files/seed/avatar-linzhixia.png", "前端工程师 · 设计系统与无障碍",
                        "写设计系统与可访问性，喜欢把审美问题量化。", "AUTHOR", 1, now, now},
                new Object[]{3L, "zhou@stacknote.dev", hash, "周野", "/api/files/seed/avatar-zhouye.png", "SRE · 发布与可观测性",
                        "关注发布、可观测性与稳定性，事故复盘爱好者。", "AUTHOR", 1, now, now}
        ));
    }

    // ==================== 分类（5 个一级专题 + 7 个子分类 = 12） ====================

    private void seedCategories(LocalDateTime now) {
        String sql = "INSERT INTO categories (id, slug, name, description, parent_id, accent_color, sort_order, created_at, updated_at) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        Object[][] rows = {
                {1L, "engineering", "工程实践", "一线工程师的故障复盘与架构取舍：只写踩过的坑，不给没上过生产环境的建议。", null, "#FF5A36", 1},
                {2L, "design-systems", "设计系统", "设计语言、组件规范与可访问性的落地记录。", null, "#4CC9F0", 2},
                {3L, "productivity", "效率工具", "把重复劳动收成一条命令的工具与方法。", null, "#9BE15D", 3},
                {4L, "engineering-quality", "研发质量", "测试、覆盖率与工程规范的务实实践。", null, "#FFB020", 4},
                {5L, "weekly-picks", "每周精选", "每周值得读的工程文章与工具合集。", null, "#B388FF", 5},
                {6L, "troubleshooting", "故障排查", "从日志到根因的排查记录。", 1L, null, 1},
                {7L, "architecture", "架构设计", "架构取舍与演进复盘。", 1L, null, 2},
                {8L, "deployment", "发布部署", "发布流程、灰度与回滚。", 1L, null, 3},
                {9L, "observability", "可观测性", "日志、指标与告警治理。", 1L, null, 4},
                {10L, "security", "安全", "协议、鉴权与安全加固。", 1L, null, 5},
                {11L, "color-contrast", "色彩与对比度", "深色主题下的配色与无障碍校验。", 2L, null, 1},
                {12L, "design-tokens", "设计令牌", "从设计稿到代码的令牌同步。", 2L, null, 2}
        };
        List<Object[]> batch = new ArrayList<>();
        for (Object[] r : rows) {
            batch.add(new Object[]{r[0], r[1], r[2], r[3], r[4], r[5], r[6], now, now});
        }
        jdbcTemplate.batchUpdate(sql, batch);
    }

    // ==================== 标签（22 个） ====================

    private void seedTags(LocalDateTime now) {
        // 顺序与 SeedContentFactory.TAG_* 常量一致（同时决定相关搜索展示顺序）
        String[] names = {"工程实践", "设计系统", "SSH", "对比度计算", "发布流程", "可观测性", "效率工具", "对比度", "WCAG AA",
                "深色模式", "正文颜色", "无障碍", "JSch", "SFTP", "设计令牌", "灰度发布", "Spring Boot",
                "代码覆盖率", "自动化测试", "告警收敛", "终端配色", "发布清单"};
        String sql = "INSERT INTO tags (id, name, created_at) VALUES (?, ?, ?)";
        List<Object[]> batch = new ArrayList<>();
        for (int i = 0; i < names.length; i++) {
            batch.add(new Object[]{(long) (i + 1), names[i], now});
        }
        jdbcTemplate.batchUpdate(sql, batch);
    }

    // ==================== 文章（48 篇） ====================

    private List<SeedContentFactory.SeedPost> seedPosts(LocalDateTime now) {
        List<SeedContentFactory.SeedPost> posts = SeedContentFactory.build(now);
        String postSql = "INSERT INTO posts (id, author_id, title, slug, summary, content_md, category_id, sub_category_id, status, visibility, "
                + "cover_image_url, cover_variant, is_featured, seo_description, publish_at, published_at, submitted_at, word_count, "
                + "reading_time_minutes, view_count, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
        List<Object[]> postBatch = new ArrayList<>();
        List<Object[]> tagBatch = new ArrayList<>();
        for (SeedContentFactory.SeedPost p : posts) {
            int words = MarkdownUtils.countWords(p.contentMd());
            int rt = MarkdownUtils.readingTimeMinutes(words);
            postBatch.add(new Object[]{
                    p.id(), p.authorId(), p.title(), p.slug(), p.summary(), p.contentMd(), p.categoryId(), p.subCategoryId(),
                    p.status().name(), p.visibility().name(), null, p.coverVariant().name(), p.featured() ? 1 : 0,
                    p.seoDescription(), p.publishAt(), p.publishedAt(), p.submittedAt(), words, rt, p.viewCount(),
                    p.createdAt(), p.updatedAt()
            });
            for (Long tagId : p.tagIds()) {
                tagBatch.add(new Object[]{p.id(), tagId});
            }
        }
        jdbcTemplate.batchUpdate(postSql, postBatch);
        jdbcTemplate.batchUpdate("INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)", tagBatch);
        return posts;
    }

    // ==================== 订阅（2455 条） ====================

    private void seedSubscriptions(LocalDateTime now) {
        Random rnd = new Random(TRAFFIC_RANDOM_SEED);
        int[] topicIds = {1, 2, 3, 4, 5};
        String sql = "INSERT INTO subscriptions (email, type, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)";
        List<Object[]> batch = new ArrayList<>(LAST_30_SUBS + PREV_30_SUBS);
        for (int i = 0; i < LAST_30_SUBS + PREV_30_SUBS; i++) {
            boolean recent = i < LAST_30_SUBS;
            LocalDateTime createdAt;
            if (recent) {
                createdAt = now.minusDays(30).plusSeconds((long) (rnd.nextDouble() * 30 * 24 * 3600));
            } else {
                createdAt = now.minusDays(60).plusSeconds((long) (rnd.nextDouble() * 30 * 24 * 3600));
            }
            int mod = i % 10;
            SubscriptionType type;
            Long categoryId = null;
            if (mod < 5) {
                type = SubscriptionType.UPDATE;
            } else if (mod < 8) {
                type = SubscriptionType.WEEKLY;
            } else {
                type = SubscriptionType.TOPIC;
                categoryId = (long) topicIds[rnd.nextInt(topicIds.length)];
            }
            String email = String.format("reader%04d@example.com", i + 1);
            batch.add(new Object[]{email, type.name(), categoryId, createdAt, createdAt});
        }
        jdbcTemplate.batchUpdate(sql, batch);
    }

    // ==================== 30 天阅读趋势 ====================

    private void seedDailyStats(LocalDateTime now, List<SeedContentFactory.SeedPost> posts) {
        LocalDate today = now.toLocalDate();
        List<SeedContentFactory.SeedPost> published = posts.stream()
                .filter(p -> p.status() == PostStatus.PUBLISHED && p.viewCount() > 0)
                .toList();
        long totalWeight = published.stream().mapToLong(SeedContentFactory.SeedPost::viewCount).sum();
        if (totalWeight <= 0) {
            return;
        }
        // 近 30 天（k=0 最旧 ~ k=29 今天）的每日总阅读量基准：前 20 天平稳，后 10 天逐步上升
        long[] recentDaily = new long[30];
        for (int k = 0; k < 30; k++) {
            int noise = new Random(TRAFFIC_RANDOM_SEED + 1 + k).nextInt(k < 20 ? 300 : 400);
            long base = k < 20 ? 2200 + k * 60L + noise - 150 : 4500 + (k - 20) * 330L + noise - 200;
            recentDaily[k] = Math.max(0, base);
        }
        // 更早 30 天 = 对应日期的 84.6%，使本月 vs 上月同期约 +18.2%
        double previousScale = 0.846;
        String sql = "INSERT INTO post_daily_stats (post_id, stat_date, view_count) VALUES (?, ?, ?)";
        List<Object[]> batch = new ArrayList<>();
        for (int d = 0; d < 60; d++) {
            // d=0 表示 59 天前，d=59 表示今天
            LocalDate statDate = today.minusDays(59L - d);
            int k = d < 30 ? d : d - 30;
            long dailyTotal = d < 30 ? Math.round(recentDaily[k] * previousScale) : recentDaily[k];
            for (SeedContentFactory.SeedPost p : published) {
                int views = (int) Math.round(dailyTotal * (double) p.viewCount() / totalWeight);
                if (views > 0) {
                    batch.add(new Object[]{p.id(), statDate, views});
                }
            }
        }
        jdbcTemplate.batchUpdate(sql, batch);
    }

    // ==================== 最近动态 ====================

    private void seedActivities(LocalDateTime now, List<SeedContentFactory.SeedPost> posts) {
        Map<Long, String> titles = new HashMap<>();
        for (SeedContentFactory.SeedPost p : posts) {
            titles.put(p.id(), p.title());
        }
        LocalDate today = now.toLocalDate();
        String sql = "INSERT INTO post_activities (user_id, post_id, post_title, type, message, badge, badge_tone, occurred_at) VALUES (?,?,?,?,?,?,?,?)";
        List<Object[]> batch = new ArrayList<>();
        String t1 = titles.get(1L), t2 = titles.get(2L), t3 = titles.get(3L), t9 = titles.get(9L), t11 = titles.get(11L);
        // 种子初始 5 条动态（固定时点）：自动保存 11:32、提交审核 10:18、昨日发布成功、3 天前存草稿、4 天前发布成功；
        // 工作台会再合并「前日及更早」最近一天的订阅聚合条目（落在昨日与存草稿之间），组成五类动态
        batch.add(row(1L, 1L, t1, "AUTOSAVE", "「" + t1 + "」自动保存", "已保存", "neutral", today.atTime(11, 32)));
        batch.add(row(1L, 9L, t9, "SUBMITTED_REVIEW", "「" + t9 + "」提交审核", "审核中", "warning", today.atTime(10, 18)));
        batch.add(row(2L, 2L, t2, "PUBLISHED", "「" + t2 + "」发布成功", "已发布", "success", today.minusDays(1).atTime(16, 40)));
        batch.add(row(1L, 11L, t11, "DRAFT_SAVED", "「" + t11 + "」存为草稿", "草稿", "neutral", today.minusDays(3).atTime(14, 20)));
        batch.add(row(3L, 3L, t3, "PUBLISHED", "「" + t3 + "」发布成功", "已发布", "success", today.minusDays(4).atTime(10, 0)));
        jdbcTemplate.batchUpdate(sql, batch);
    }

    private static Object[] row(Long userId, Long postId, String title, String type, String message,
                                String badge, String tone, LocalDateTime at) {
        return new Object[]{userId, postId, title, type, message, badge, tone, at};
    }

    // ==================== 搜索词 ====================

    private void seedSearchKeywords(LocalDateTime now) {
        Object[][] rows = {
                {"深色模式", 1200L}, {"SSH 握手失败", 860L}, {"对比度", 540L}, {"发布流程", 420L}, {"设计令牌", 310L},
                {"对比度计算", 120L}, {"WCAG AA", 90L}, {"灰度发布", 75L}, {"告警收敛", 60L}, {"代码覆盖率", 45L}
        };
        String sql = "INSERT INTO search_keywords (keyword, search_count, created_at, updated_at) VALUES (?, ?, ?, ?)";
        List<Object[]> batch = new ArrayList<>();
        for (Object[] r : rows) {
            batch.add(new Object[]{r[0], r[1], now, now});
        }
        jdbcTemplate.batchUpdate(sql, batch);
    }
}
