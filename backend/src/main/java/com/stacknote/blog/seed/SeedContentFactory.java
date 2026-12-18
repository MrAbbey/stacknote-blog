package com.stacknote.blog.seed;

import com.stacknote.blog.common.util.MarkdownUtils;
import com.stacknote.blog.domain.enums.CoverVariant;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 48 篇演示文章内容工厂：12 篇手工精写 + 36 篇模板生成
 * 状态分布：39 已发布 / 6 草稿 / 3 审核中
 *
 * 关键口径（与原型/测试用例对齐）：
 * - 已发布文章预计阅读时长合计 320 分钟 → 均值 8.2 分钟；本月发布均值比上月高约 0.4 分钟
 * - 已发布文章 view_count 合计 128,400
 * - 热门标签计数：工程实践12/设计系统8/SSH6/深色模式5/发布流程4/可观测性3/效率工具3/对比度3/WCAG AA2/JSch2
 * - 模板正文不包含「对比度」一词，搜索「对比度」仅命中 3 篇手工文章
 * - 本月新建文章 6 篇（6 篇本月发布的文章），其余文章创建时间在更早月份
 */
public final class SeedContentFactory {

    private static final long AUTHOR_CHEN = 1L;
    private static final long AUTHOR_LIN = 2L;
    private static final long AUTHOR_ZHOU = 3L;

    // 标签 id 约定（顺序同时决定相关搜索的展示顺序）
    public static final long TAG_ENGINEERING = 1L;      // 工程实践
    public static final long TAG_DESIGN_SYSTEM = 2L;    // 设计系统
    public static final long TAG_SSH = 3L;              // SSH
    public static final long TAG_CONTRAST_CALC = 4L;    // 对比度计算
    public static final long TAG_RELEASE = 5L;          // 发布流程
    public static final long TAG_OBSERVABILITY = 6L;    // 可观测性
    public static final long TAG_PRODUCTIVITY = 7L;     // 效率工具
    public static final long TAG_CONTRAST = 8L;         // 对比度
    public static final long TAG_WCAG = 9L;             // WCAG AA
    public static final long TAG_DARK_MODE = 10L;       // 深色模式
    public static final long TAG_BODY_COLOR = 11L;      // 正文颜色
    public static final long TAG_A11Y = 12L;            // 无障碍
    public static final long TAG_JSCH = 13L;            // JSch
    public static final long TAG_SFTP = 14L;            // SFTP
    public static final long TAG_DESIGN_TOKEN = 15L;    // 设计令牌
    public static final long TAG_CANARY = 16L;          // 灰度发布
    public static final long TAG_SPRING_BOOT = 17L;     // Spring Boot
    public static final long TAG_COVERAGE = 18L;        // 代码覆盖率
    public static final long TAG_AUTO_TEST = 19L;       // 自动化测试
    public static final long TAG_ALERT = 20L;           // 告警收敛
    public static final long TAG_TERMINAL = 21L;        // 终端配色
    public static final long TAG_RELEASE_LIST = 22L;    // 发布清单

    private static final String[] SUBTOPICS = {
            "边界条件与回滚", "可观测性与验证", "团队协作与评审", "性能与容量", "安全与权限", "自动化与回归",
            "配置与环境一致性", "文档与知识沉淀", "故障演练", "发布节奏控制", "数据一致性与校验", "依赖管理与升级",
            "日志规范", "缓存与降级", "接口兼容性", "压测与容量评估", "权限审计", "变更窗口管理"
    };

    private static final String[] PARAGRAPHS = {
            "上线前的最后一道检查往往最容易被省略。我们的做法是把关键路径的验证步骤写成可执行脚本，任何一次发布都跑同一套流程，避免依赖个人记忆。",
            "排查问题时先缩小范围再下结论。把现象、影响面、最近变更和可复现步骤写在同一个文档里，团队成员可以并行验证，而不是反复在聊天窗口里补充上下文。",
            "配置与代码分离之后，配置本身的变更同样需要评审和回滚。把高频调整的参数集中管理，并在变更记录里写清楚原因和预期影响，可以显著降低凌晨被告警叫醒的概率。",
            "监控指标要围绕用户能感知的结果来设计。请求成功率、延迟分位值和队列积压比单纯的机器负载更能说明系统是否健康，也更容易与业务目标对齐。",
            "接口边界清晰是长期可维护的前提。输入做严格校验，输出保持稳定结构，错误信息保留可读的中文提示，调用方就能在第一时间判断问题出在哪一侧。",
            "自动化测试的价值在于回归。优先覆盖核心路径与曾经出过问题的边界条件，用少量稳定的用例守住底线，再根据缺陷分布逐步补充，而不是追求一次写满所有分支。",
            "文档不是写完就结束的交付物。把关键决策、取舍理由和验证结果记录在仓库里，并与代码一起评审，下次有人接手时能直接看到当时的上下文，而不是重新踩一遍坑。",
            "容量规划需要数据支撑。记录高峰时段的真实流量与资源消耗，按最坏情况预留余量，并定期回放压测结果，才能在业务增长时提前发现瓶颈。",
            "权限设计遵循最小可用原则。每类角色只保留完成工作所必需的权限，敏感操作保留审计记录，异常路径统一返回清晰的错误码，便于排查也便于测试。",
            "一次有效的复盘不止于找到根因。把时间线、影响范围、临时措施和长期改进项整理成清单，给每一项指定负责人和截止时间，并在下一次迭代里逐项确认关闭。"
    };

    private static final String[] LISTS = {
            "先记录现状与基线数据，再开始改动。",
            "把可回滚作为每次变更的默认要求。",
            "关键步骤保留日志与截图，方便事后核对。",
            "复杂改动拆成小步提交，每一步都可独立验证。",
            "与上下游提前对齐时间窗口，避免同时变更。",
            "把常见问题整理成速查表，减少重复沟通。"
    };

    private static final String[] CALLOUTS = {
            "建议：把上面这条经验补进团队检查清单，并在下次评审时逐项确认。",
            "建议：在预发环境完整演练一遍流程，确认异常路径同样可以恢复。",
            "建议：用脚本固化重复步骤，让每次执行的结果保持一致。",
            "建议：为关键指标设置合理的阈值，并在超过阈值时及时通知负责人。",
            "建议：变更完成后保留观察窗口，确认核心指标稳定再结束发布。"
    };

    private SeedContentFactory() {
    }

    public record SeedPost(
            long id, long authorId, String title, String slug, String summary, String contentMd,
            Long categoryId, Long subCategoryId, PostStatus status, PostVisibility visibility,
            CoverVariant coverVariant, boolean featured, List<Long> tagIds, long viewCount,
            LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime publishedAt,
            LocalDateTime submittedAt, LocalDateTime publishAt, String seoDescription
    ) {
    }

    private static LocalDateTime daysAgoAt(LocalDateTime now, int daysAgo, int hour, int minute) {
        return now.toLocalDate().minusDays(daysAgo).atTime(hour, minute);
    }

    private static SeedPost published(long id, long authorId, String title, String slug, String summary, String baseMd,
                                      int readingMinutes, long categoryId, Long subCategoryId, CoverVariant variant,
                                      boolean featured, List<Long> tagIds, long viewCount, int daysAgo,
                                      LocalDateTime now, String seo) {
        String content = expandContent(baseMd, readingMinutes, title, (int) id);
        LocalDateTime publishedAt = daysAgoAt(now, daysAgo, 9, 0);
        LocalDateTime createdAt = publishedAt.minusDays(2).withHour(20).withMinute(15);
        return new SeedPost(id, authorId, title, slug, summary, content, categoryId, subCategoryId,
                PostStatus.PUBLISHED, PostVisibility.PUBLIC, variant, featured, tagIds, viewCount,
                createdAt, publishedAt, publishedAt, null, publishedAt, seo);
    }

    private static SeedPost nonPublished(long id, long authorId, String title, String slug, String summary, String baseMd,
                                         int readingMinutes, long categoryId, Long subCategoryId, PostStatus status,
                                         CoverVariant variant, List<Long> tagIds, int createdDaysAgo,
                                         int updatedDaysAgo, Integer submittedDaysAgo, LocalDateTime now) {
        String content = expandContent(baseMd, readingMinutes, title, (int) id);
        LocalDateTime createdAt = daysAgoAt(now, createdDaysAgo, 20, 15);
        LocalDateTime updatedAt = daysAgoAt(now, updatedDaysAgo, 14, 30);
        LocalDateTime submittedAt = submittedDaysAgo == null ? null : daysAgoAt(now, submittedDaysAgo, 15, 20);
        if (submittedAt != null && submittedAt.isAfter(updatedAt)) {
            updatedAt = submittedAt;
        }
        return new SeedPost(id, authorId, title, slug, summary, content, categoryId, subCategoryId, status,
                PostVisibility.PUBLIC, variant, false, tagIds, 0, createdAt, updatedAt, null, submittedAt, null, null);
    }

    /**
     * 追加「实践要点」小节把正文扩写到目标阅读时长：
     * 最终字数位于 ((分钟-1)*300, 分钟*300] 内，保证 ceil(words/300) == 目标分钟数。
     */
    static String expandContent(String base, int targetMinutes, String title, int seed) {
        int minWords = (targetMinutes - 1) * 300 + 1;
        int maxWords = targetMinutes * 300;
        int target = minWords + 20;
        StringBuilder sb = new StringBuilder(base == null ? "" : base.trim());
        int words = MarkdownUtils.countWords(sb.toString());
        int n = 1;
        while (words < target && n < 500) {
            String extra = extraSection(n, seed);
            int before = sb.length();
            if (before > 0) {
                sb.append("\n\n");
            }
            sb.append(extra);
            int w2 = MarkdownUtils.countWords(sb.toString());
            if (w2 > maxWords) {
                sb.setLength(before);
                break;
            }
            words = w2;
            n++;
        }
        return sb.toString();
    }

    private static String extraSection(int n, int seed) {
        int s = seed * 7 + n * 3;
        String subtopic = SUBTOPICS[Math.floorMod(s, SUBTOPICS.length)];
        String para = PARAGRAPHS[Math.floorMod(seed * 3 + n, PARAGRAPHS.length)];
        String l1 = LISTS[Math.floorMod(seed + n, LISTS.length)];
        String l2 = LISTS[Math.floorMod(seed + n + 2, LISTS.length)];
        String callout = CALLOUTS[Math.floorMod(seed * 2 + n, CALLOUTS.length)];
        return "## 实践要点 " + n + "：" + subtopic + "\n\n"
                + para + "\n\n"
                + "- " + l1 + "\n"
                + "- " + l2 + "\n\n"
                + "> [!TIP]\n"
                + "> " + callout;
    }

    /** 已发布生成文章（31 篇）的预计阅读时长：本月 4 篇 10/9/8/7，上月 13 篇 9 + 2 篇 8，更早 2 篇 8 + 10 篇 7 */
    private static int generatedReadingMinutes(int idx) {
        if (idx == 0) return 10;
        if (idx == 1) return 9;
        if (idx == 2) return 8;
        if (idx == 3) return 7;
        if (idx <= 16) return 9;
        if (idx <= 20) return 8;
        return 7;
    }

    /** 已发布生成文章的标签归属（严格对齐热门标签口径） */
    private static Map<Long, List<Long>> publishedTagMap() {
        Map<Long, List<Long>> map = new HashMap<>();
        for (long id = 13; id <= 21; id++) {
            map.put(id, List.of(TAG_ENGINEERING));
        }
        map.put(22L, List.of(TAG_SSH));
        map.put(23L, List.of(TAG_SSH, TAG_JSCH));
        map.put(24L, List.of(TAG_SSH));
        for (long id = 26; id <= 32; id++) {
            map.put(id, List.of(TAG_DESIGN_SYSTEM));
        }
        map.put(34L, List.of(TAG_SSH, TAG_PRODUCTIVITY));
        map.put(35L, List.of(TAG_SSH, TAG_PRODUCTIVITY));
        map.put(36L, List.of(TAG_DARK_MODE, TAG_PRODUCTIVITY));
        map.put(37L, List.of(TAG_DARK_MODE));
        map.put(38L, List.of(TAG_DARK_MODE));
        map.put(39L, List.of(TAG_RELEASE));
        map.put(41L, List.of(TAG_OBSERVABILITY));
        map.put(42L, List.of(TAG_OBSERVABILITY));
        map.put(43L, List.of(TAG_RELEASE));
        map.put(44L, List.of(TAG_OBSERVABILITY));
        map.put(45L, List.of(TAG_DESIGN_SYSTEM));
        map.put(46L, List.of(TAG_RELEASE));
        return map;
    }

    public static List<SeedPost> build(LocalDateTime now) {
        List<SeedPost> list = new ArrayList<>();

        // ==================== 12 篇手工精写 ====================

        String p1 = """
                ## 01 问题现象

                生产环境 SFTP 连接在批量作业中频繁超时，客户端日志停在 Kex 协商阶段，没有抛出可用的异常堆栈。

                ```java
                JSch jsch = new JSch();
                Session session = jsch.getSession("deploy", "sftp.internal", 22);
                session.setConfig("StrictHostKeyChecking", "no");
                session.connect(10_000);
                ```

                > [!WARNING]
                > 踩坑提示：先用最小复现脚本把客户端与服务端的算法列表打印出来，再谈兼容性；没有算法交集，任何超时重试都是浪费时间。

                ## 02 根因定位

                打开 JSch 日志后可以看到 `kex: server: diffie-hellman-group14-sha1,...`，而 JSch 2.2.x 的默认算法列表已经移除了 SHA-1 相关的 Kex 算法。

                ### 2.1 最小复现脚本

                ```java
                session.setConfig("kex", "diffie-hellman-group1-sha1");
                session.setConfig("server_host_key", "ssh-rsa");
                session.connect(30_000);
                ```

                ## 03 解决方案与边界

                - 临时方案：显式指定服务端支持的 Kex 与 HostKey 算法，快速恢复批量作业。
                - 长期方案：推动服务端升级到 SHA-2 算法族，并在发布流程里加入算法兼容性检查。
                - 验证方式：在预发环境用同一套脚本跑通握手后再灰度到生产。

                > [!TIP]
                > 建议：把客户端与服务端的算法协商结果打印到启动日志，出现握手失败时可以第一时间定位。

                ![JSch 握手排查示意图](/api/files/seed/diagram-jsch.png)
                """;

        String p2 = """
                ## 为什么纯白正文反而刺眼

                在 `#0B0D10` 的深色背景上，纯白 `#FFFFFF` 的对比度接近 19:1，远高于 WCAG AA 对正文 4.5:1 的要求。对比度过高会让长文阅读产生光晕感，眼睛更容易疲劳。

                ```javascript
                // 相对亮度与对比度速算
                function contrast(l1, l2) {
                  const hi = Math.max(l1, l2);
                  const lo = Math.min(l1, l2);
                  return (hi + 0.05) / (lo + 0.05);
                }
                ```

                > [!WARNING]
                > 踩坑提示：不要把「对比度越高越清楚」当成默认前提，正文与次级文字需要分层。

                ## 可量化的取色方法

                - 主文字使用 `#F2F5F8`，正文使用 `#D5DEE8`
                - 次级文字使用 `#A7B2C0`，辅助说明不低于 4.5:1
                - 主色 `#FF5A36` 只用于强调与按钮，不用于长段正文

                > [!TIP]
                > 建议：在组件库里为每一组前景色/背景色标注对比度数值，评审时直接查表。

                ![深色界面对比度示意](/api/files/seed/diagram-contrast.png)
                """;

        String p3 = """
                ## 从 12 步手动操作到 1 条命令

                过去的发布流程需要在多个页面之间切换：合并分支、打标签、构建镜像、更新配置、触发部署、通知群聊。每一步都可能漏掉。

                ```bash
                #!/usr/bin/env bash
                set -euo pipefail
                version="$1"
                git tag "v${version}"
                git push origin "v${version}"
                ./scripts/build-image.sh "${version}"
                ./scripts/deploy.sh "${version}"
                ```

                > [!WARNING]
                > 踩坑提示：脚本里不要写死环境地址与凭据，统一从环境变量或密钥管理读取。

                ## 清单化才是关键

                - `release-check.sh` 负责发布前检查：测试、版本号、变更记录
                - `deploy.sh` 负责部署与自动回滚
                - `notify.sh` 负责把结果同步到群聊

                > [!TIP]
                > 建议：把发布清单固化进仓库，任何新同学照着 README 就能完成一次发布。

                ![发布流水线示意图](/api/files/seed/diagram-pipeline.png)
                """;

        String p4 = """
                ## 先问清楚这五个问题

                拆分单体不是目的，什么时候不该拆、拆完的运维成本谁承担，比技术选型更重要。

                1. 当前模块是否存在独立的扩缩容需求？
                2. 团队是否具备独立部署与排障的能力？
                3. 数据边界是否清晰，能否接受最终一致？
                4. 拆分后的链路追踪与告警是否已经就位？
                5. 回滚方案是否经过演练？

                > [!WARNING]
                > 踩坑提示：拆分前没有统一的链路追踪，故障定位时间往往会翻倍。

                ```yaml
                deployment:
                  replicas: 3
                  strategy: rolling
                  maxUnavailable: 1
                ```

                ## 一个务实的中间态

                先按模块化单体组织代码与数据，等到扩容或发布节奏真实出现冲突时再拆。

                > [!TIP]
                > 建议：把五项问题写进架构评审模板，拆分提案必须逐项回答。
                """;

        String p5 = """
                ## 事故经过

                灰度发布卡在 5% 超过二十分钟，配置中心推送一个键值错误，导致 200 台机器同时重启配置监听线程。

                ```yaml
                gray:
                  percent: 5
                  interval: 60s
                  rollbackOnError: true
                ```

                > [!WARNING]
                > 踩坑提示：配置变更也要走灰度，问题不在配置，而在发布节奏没有刹车。

                ## 复盘要点

                - 配置推送增加分批与限速，单批不超过 10% 节点
                - 监听线程对异常做退避重试，避免瞬时风暴
                - 灰度期间配置中心与发布平台联动，异常自动暂停

                > [!TIP]
                > 建议：把配置变更纳入发布日历，与代码发布共用同一套灰度策略。
                """;

        String p6 = """
                ## 告警噪声的真实成本

                从 1400 条日告警到 60 条，我们删掉了什么、合并了什么、又新加了什么。

                - 删除：重复的阈值告警与无人处理的低优先级通知
                - 合并：同源故障合并为一条服务级告警，附带原因聚合
                - 新增：SLO 燃烧率告警与关键链路端到端探测

                ```promql
                sum(rate(http_requests_total{status=~"5.."}[5m]))
                  / sum(rate(http_requests_total[5m])) > 0.05
                ```

                > [!WARNING]
                > 踩坑提示：阈值定得太低会让人对告警麻木，最终真正的问题也被忽略。

                > [!TIP]
                > 建议：每条告警都必须绑定明确的处理人、处理手册与升级路径。
                """;

        String p7 = """
                ## 为什么需要量化检查

                正文 4.5:1、大字 3:1 只是底线，把对比度检查放进设计系统，而不是靠设计师肉眼判断。

                ```javascript
                function luminance(r, g, b) {
                  const [rs, gs, bs] = [r, g, b].map(v => {
                    const c = v / 255;
                    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
                  });
                  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
                }
                ```

                > [!WARNING]
                > 踩坑提示：只测了主色与背景色，却漏掉了禁用态与占位文字，这两处最容易不达标。

                ## 检查清单

                - 正文与背景 ≥ 4.5:1
                - 大号标题 ≥ 3:1
                - 禁用态、占位文字逐项记录
                - 每套主题在 CI 中自动输出对比度报告

                > [!TIP]
                > 建议：把检查脚本挂到设计令牌的合并请求里，不达标直接拦截。
                """;

        String p8 = """
                ## 现象

                ANSI 16 色在深色主题下的实际亮度差异，以及我们重新映射调色板的完整记录。

                ```bash
                # 打印 16 色亮度采样
                for i in $(seq 0 15); do
                  printf "\\e[48;5;%sm  %02d  \\e[0m" "$i" "$i"
                done
                echo
                ```

                > [!WARNING]
                > 踩坑提示：终端主题的 `red` 并不等于设计稿里的红，颜色 1 与颜色 9 常常亮度差异巨大。

                - 为 16 色建立亮度阶梯，确保相邻颜色可区分
                - 日志高亮只使用语义色：error、warn、info、debug
                - 在亮色与深色终端下各截一张图对比

                > [!TIP]
                > 建议：把终端配色与网页设计令牌统一维护，避免两套色板各说各话。
                """;

        String p9 = """
                ## 现象

                执行 `mvn package` 时提示 `repackage failed: Unable to find main class`，单独运行 Shade 插件却正常。

                ```xml
                <plugin>
                  <groupId>org.springframework.boot</groupId>
                  <artifactId>spring-boot-maven-plugin</artifactId>
                  <executions>
                    <execution>
                      <goals><goal>repackage</goal></goals>
                    </execution>
                  </executions>
                </plugin>
                ```

                > [!WARNING]
                > 踩坑提示：maven-shade-plugin 会替换掉 Spring Boot 生成的 MANIFEST，两个插件不要同时负责打包。

                ## 排查思路

                - 确认入口类与 `spring-boot-starter-parent` 的插件配置
                - 移除 Shade 插件或改用 Assembly 处理非 Spring 模块
                - 在 CI 中增加 `jar tf` 检查入口类是否存在

                > [!TIP]
                > 建议：只在需要合并依赖的独立工具模块里使用 Shade，业务服务统一使用 Spring Boot 插件。
                """;

        String p10 = """
                ## 复现目标

                用 Apache MINA SSHD 搭一个只支持 SHA-1 Kex 算法的测试服务端，稳定复现 JSch 客户端的握手失败。

                ```java
                SshServer sshd = SshServer.setUpDefaultServer();
                sshd.setPort(2222);
                sshd.setKeyPairProvider(new SimpleGeneratorHostKeyProvider());
                sshd.start();
                ```

                > [!WARNING]
                > 踩坑提示：不同版本的 MINA SSHD 默认算法不同，需要在测试里显式声明支持的 Kex 列表。

                - 记录客户端与服务端日志
                - 分析算法列表差异
                - 作为回归测试用例保留
                """;

        String p11 = """
                ## 覆盖率不是目的

                覆盖率数字好看但线上缺陷不断，问题通常出在只测了执行路径，没有测断言与边界。

                ```xml
                <plugin>
                  <groupId>org.jacoco</groupId>
                  <artifactId>jacoco-maven-plugin</artifactId>
                  <configuration>
                    <rules>
                      <rule>
                        <element>BUNDLE</element>
                        <limits>
                          <limit><counter>LINE</counter><value>COVEREDRATIO</value><minimum>0.60</minimum></limit>
                        </limits>
                      </rule>
                    </rules>
                  </configuration>
                </plugin>
                ```

                > [!WARNING]
                > 踩坑提示：不要为了达标去写只调用不校验断言的测试。

                - 以核心路径覆盖率为基线
                - 新代码要求增量覆盖率
                - 评审时关注断言质量
                """;

        String p12 = """
                ## 为什么要做视觉回归

                深色主题下的阴影、透明度与边框差异很微妙，单靠肉眼评审很容易漏过。

                ```bash
                npx playwright test visual.spec.ts --update-snapshots
                ```

                > [!WARNING]
                > 踩坑提示：截图前必须等待字体与图片加载完成，否则像素差异会一直抖动。

                - 统一视口与设备像素比
                - 对动态区域做遮罩
                - 阈值内自动通过，超出阈值的差异进入人工评审
                """;

        list.add(published(1, AUTHOR_CHEN, "JSch 算法协商失败：一次 SSH 握手超时的完整排查", "jsch-ssh-negotiation-failure",
                "从抓包到源码断点，还原生产环境 SSH 握手失败的根因，并给出可落地的临时规避与长期修复方案。",
                p1, 12, 1, 6L, CoverVariant.ORANGE, true,
                List.of(TAG_SSH, TAG_JSCH, TAG_SFTP), 12400, 9, now,
                "从 JSch 算法协商失败定位到生产 SFTP 服务端仅支持 SHA-1 的完整过程。"));
        list.add(published(2, AUTHOR_LIN, "深色界面对比度陷阱：别再用纯白当正文色", "dark-mode-contrast-trap",
                "为什么 #FFFFFF 在大面积深色背景上反而更累眼，以及一套可量化的取色与校验方法。",
                p2, 8, 2, 11L, CoverVariant.CYAN, false,
                List.of(TAG_CONTRAST, TAG_CONTRAST_CALC, TAG_WCAG, TAG_DARK_MODE, TAG_BODY_COLOR), 8900, 14, now, null));
        list.add(published(3, AUTHOR_ZHOU, "把重复的发布流程收成一条命令", "release-pipeline-one-command",
                "从 12 步手工操作到 1 条脚本：可复用的发布清单模板与回滚策略。",
                p3, 6, 3, null, CoverVariant.ORANGE, false, List.of(TAG_RELEASE), 6200, 21, now, null));
        list.add(published(4, AUTHOR_CHEN, "把单体拆成服务之前，先回答这五个问题", "before-splitting-monolith",
                "拆分不是目的，什么时候不该拆、拆完的运维成本谁承担，比技术选型更重要。",
                p4, 10, 1, 7L, CoverVariant.DUSK, false, List.of(TAG_ENGINEERING), 7100, 17, now, null));
        list.add(published(5, AUTHOR_ZHOU, "灰度发布卡在 5%：一次配置中心雪崩的复盘", "canary-release-config-avalanche",
                "一个键值推送把 200 台机器同时打挂，问题不在配置，而在发布节奏没有刹车。",
                p5, 9, 1, 8L, CoverVariant.CYAN, false, List.of(TAG_ENGINEERING), 5400, 25, now, null));
        list.add(published(6, AUTHOR_LIN, "告警太多等于没有告警：收敛噪声的三个步骤", "alert-noise-reduction",
                "从 1400 条日告警到 60 条，我们删掉了什么、合并了什么、又新加了什么。",
                p6, 7, 1, 9L, CoverVariant.DUSK, false, List.of(TAG_ENGINEERING), 4800, 32, now, null));
        list.add(published(7, AUTHOR_LIN, "用 WCAG 工具量化配色对比度：一份可复用的检查清单", "wcag-contrast-checklist",
                "正文 4.5:1、大字 3:1 只是底线，把对比度检查放进设计系统而不是靠肉眼。",
                p7, 6, 2, 11L, CoverVariant.CYAN, false, List.of(TAG_CONTRAST, TAG_WCAG, TAG_A11Y), 4300, 29, now, null));
        list.add(published(8, AUTHOR_ZHOU, "终端配色与对比度：日志高亮为什么在深色背景下失效", "terminal-contrast-dark-mode",
                "ANSI 16 色在深色主题下的实际亮度差异，以及我们重新映射调色板的完整记录。",
                p8, 9, 1, 9L, CoverVariant.ORANGE, false, List.of(TAG_CONTRAST, TAG_DARK_MODE, TAG_TERMINAL), 3900, 38, now, null));

        list.add(nonPublished(9, AUTHOR_CHEN, "Spring Boot repackage 与 Shade 插件冲突排查", "spring-boot-repackage-shade-conflict",
                "mvn package 报找不到主类？一次插件冲突的完整定位记录。", p9, 8, 1, 8L, PostStatus.REVIEWING,
                CoverVariant.DUSK, List.of(TAG_SPRING_BOOT, TAG_RELEASE), 22, 2, 2, now));
        list.add(nonPublished(10, AUTHOR_CHEN, "用 MINA SSHD 复现 Kex 协商失败", "mina-sshd-reproduce-kex-failure",
                "搭一个只支持 SHA-1 的测试服务端，稳定复现 JSch 握手失败。", p10, 6, 1, 10L, PostStatus.DRAFT,
                CoverVariant.ORANGE, List.of(TAG_SSH, TAG_JSCH), 20, 1, null, now));
        list.add(nonPublished(11, AUTHOR_CHEN, "代码覆盖率标准怎么落地才不流于形式", "code-coverage-practice",
                "覆盖率数字好看但缺陷不断，问题出在没有校验断言与边界。", p11, 7, 4, null, PostStatus.DRAFT,
                CoverVariant.CYAN, List.of(TAG_COVERAGE, TAG_AUTO_TEST), 21, 3, null, now));
        list.add(nonPublished(12, AUTHOR_LIN, "Visual Regression 在暗色主题下的落地实践", "visual-regression-dark-theme",
                "深色主题的阴影与透明度差异很微妙，用视觉回归把它们固定下来。", p12, 6, 2, 11L, PostStatus.DRAFT,
                CoverVariant.DUSK, List.of(TAG_DESIGN_SYSTEM, TAG_DARK_MODE), 24, 5, null, now));

        // ==================== 36 篇模板生成 ====================
        // 已发布生成文章 31 篇：view_count 按权重分配合计 75400（加上手工文章 53000 共 128400）
        int[] publishedIds = {13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32, 34, 35, 36, 37, 38, 39, 41, 42, 43, 44, 45, 46};
        List<GenDef> genPublished = new ArrayList<>();
        for (int i = 0; i < publishedIds.length; i++) {
            int daysAgo = i < 4 ? new int[]{3, 5, 7, 11}[i] : 19 + (i - 4) * 2;
            genPublished.add(new GenDef(publishedIds[i], generatedReadingMinutes(i), daysAgo));
        }
        List<GenDef> genDrafts = List.of(new GenDef(25, 6, 0), new GenDef(40, 5, 0), new GenDef(47, 5, 0));
        List<GenDef> genReviewing = List.of(new GenDef(33, 7, 0), new GenDef(48, 6, 0));

        Map<Long, List<Long>> pubTags = publishedTagMap();
        Map<Long, String[]> meta = generatedMeta();
        long totalPublishedGeneratedViews = 75400L;
        long totalWeight = 31L * 32L / 2;
        long assigned = 0;
        for (int i = 0; i < genPublished.size(); i++) {
            GenDef g = genPublished.get(i);
            String[] m = meta.get(g.id());
            String title = m[0], summary = m[1], lang = m[2], code = m[3];
            long weight = 31L - i;
            long views = (i == 30) ? totalPublishedGeneratedViews - assigned
                    : Math.round(totalPublishedGeneratedViews * (double) weight / totalWeight);
            assigned += views;
            String content = generateContent(title, lang, code, diagramFor(g.id()), g.readingMinutes());
            LocalDateTime publishedAt = daysAgoAt(now, g.daysAgo(), 9, 0);
            LocalDateTime createdAt = publishedAt.minusDays(2).withHour(20).withMinute(15);
            list.add(new SeedPost(g.id(), authorFor(g.id()), title, slugFor(title, g.id()), summary, content,
                    categoryFor(g.id()), subCategoryFor(g.id()), PostStatus.PUBLISHED, PostVisibility.PUBLIC,
                    variantFor(g.id()), false, pubTags.getOrDefault(g.id(), List.of(TAG_ENGINEERING)), views,
                    createdAt, publishedAt, publishedAt, null, publishedAt, null));
        }
        for (GenDef g : genReviewing) {
            String[] m = meta.get(g.id());
            String title = m[0], summary = m[1], lang = m[2], code = m[3];
            String content = generateContent(title, lang, code, diagramFor(g.id()), g.readingMinutes());
            LocalDateTime createdAt = daysAgoAt(now, 22, 20, 15);
            LocalDateTime updatedAt = daysAgoAt(now, 1, 14, 30);
            list.add(new SeedPost(g.id(), authorFor(g.id()), title, slugFor(title, g.id()), summary, content,
                    categoryFor(g.id()), subCategoryFor(g.id()), PostStatus.REVIEWING, PostVisibility.PUBLIC,
                    variantFor(g.id()), false, tagsForNonPublished(g.id()), 0, createdAt, updatedAt, null, updatedAt, null, null));
        }
        for (GenDef g : genDrafts) {
            String[] m = meta.get(g.id());
            String title = m[0], summary = m[1], lang = m[2], code = m[3];
            String content = generateContent(title, lang, code, diagramFor(g.id()), g.readingMinutes());
            LocalDateTime createdAt = daysAgoAt(now, 25, 20, 15);
            LocalDateTime updatedAt = daysAgoAt(now, 2, 14, 30);
            list.add(new SeedPost(g.id(), authorFor(g.id()), title, slugFor(title, g.id()), summary, content,
                    categoryFor(g.id()), subCategoryFor(g.id()), PostStatus.DRAFT, PostVisibility.PUBLIC,
                    variantFor(g.id()), false, tagsForNonPublished(g.id()), 0, createdAt, updatedAt, null, null, null, null));
        }
        return list;
    }

    private record GenDef(long id, int readingMinutes, int daysAgo) {
    }

    private static long authorFor(long id) {
        if (id >= 26 && id <= 33) return AUTHOR_LIN;
        if (id >= 34 && id <= 40) return AUTHOR_ZHOU;
        if (id == 45 || id == 46) return AUTHOR_LIN;
        if (id == 47) return AUTHOR_ZHOU;
        return AUTHOR_CHEN;
    }

    private static Long categoryFor(long id) {
        if (id >= 13 && id <= 25) return 1L;
        if (id >= 26 && id <= 33) return 2L;
        if (id >= 34 && id <= 40) return 3L;
        if (id >= 41 && id <= 44) return 4L;
        if (id >= 45 && id <= 48) return 5L;
        return 1L;
    }

    private static Long subCategoryFor(long id) {
        if (id >= 13 && id <= 24) {
            long[] subs = {6L, 7L, 8L, 9L, 10L};
            return subs[(int) ((id - 13) % subs.length)];
        }
        if (id == 25) return 10L;
        if (id >= 26 && id <= 32) {
            return ((id - 26) % 2 == 0) ? 11L : 12L;
        }
        if (id == 33) return 11L;
        return null;
    }

    private static List<Long> tagsForNonPublished(long id) {
        return switch ((int) id) {
            case 25 -> List.of(TAG_ENGINEERING);
            case 33 -> List.of(TAG_DESIGN_SYSTEM, TAG_DARK_MODE);
            case 40 -> List.of(TAG_PRODUCTIVITY);
            case 47 -> List.of(TAG_RELEASE);
            case 48 -> List.of(TAG_PRODUCTIVITY, TAG_DESIGN_SYSTEM);
            default -> List.of(TAG_ENGINEERING);
        };
    }

    private static String diagramFor(long id) {
        return switch ((int) (id % 3)) {
            case 0 -> "diagram-jsch.png";
            case 1 -> "diagram-contrast.png";
            default -> "diagram-pipeline.png";
        };
    }

    /** 36 篇生成文章的 {标题, 摘要, 语言, 代码片段} */
    private static Map<Long, String[]> generatedMeta() {
        Map<Long, String[]> m = new HashMap<>();
        String javaCode = "public record Result<T>(boolean ok, T data) {\n    public static <T> Result<T> success(T data) {\n        return new Result<>(true, data);\n    }\n}";
        String bashCode = "#!/usr/bin/env bash\nset -euo pipefail\necho \"start task\"\n./scripts/run.sh";
        String cssCode = ":root {\n  --color-accent: #FF5A36;\n  --color-surface: #161A20;\n}";
        String yamlCode = "service:\n  replicas: 3\n  healthcheck: /actuator/health\n  timeout: 5s";

        addMeta(m, 13, "Java 21 虚拟线程在批处理任务中的取舍", javaCode, "java");
        addMeta(m, 14, "一次数据库慢查询的索引复盘", "SELECT id, title FROM posts WHERE status = 'PUBLISHED' ORDER BY published_at DESC LIMIT 20;", "sql");
        addMeta(m, 15, "分布式锁选型：Redis 还是数据库", javaCode, "java");
        addMeta(m, 16, "用 Arthas 定位线上 CPU 飙升", "thread -n 3\ntrace com.example.OrderService createOrder", "bash");
        addMeta(m, 17, "微服务链路追踪的最小落地集", yamlCode, "yaml");
        addMeta(m, 18, "从零搭建日志聚合：从采集到检索", yamlCode, "yaml");
        addMeta(m, 19, "Nginx 长连接超时的三个隐蔽原因", "keepalive_timeout 65;\nproxy_read_timeout 60s;", "nginx");
        addMeta(m, 20, "容器内存限制下的 JVM 参数调优", "java -XX:MaxRAMPercentage=75 -jar app.jar", "bash");
        addMeta(m, 21, "接口幂等设计的四种实现", javaCode, "java");
        addMeta(m, 22, "消息队列积压的应急处理手册", bashCode, "bash");
        addMeta(m, 23, "数据库连接池泄漏排查记录", yamlCode, "yaml");
        addMeta(m, 24, "灰度回滚的自动化脚本设计", bashCode, "bash");

        addMeta(m, 25, "线程池参数到底怎么设", javaCode, "java");
        addMeta(m, 26, "设计令牌从 Figma 到 CSS 变量的同步方案", cssCode, "css");
        addMeta(m, 27, "深色主题下的阴影与层级表达", cssCode, "css");
        addMeta(m, 28, "组件库无障碍检查清单", cssCode, "css");
        addMeta(m, 29, "间距系统的八点栅格实践", cssCode, "css");
        addMeta(m, 30, "图标一致性：描边与填充的选择", cssCode, "css");
        addMeta(m, 31, "表单校验提示的文案与视觉规范", cssCode, "css");
        addMeta(m, 32, "响应式断点与内容优先的设计方法", "@media (max-width: 768px) {\n  .grid { grid-template-columns: 1fr; }\n}", "css");
        addMeta(m, 33, "动效时长与缓动曲线的取值依据", ".card { transition: transform 180ms cubic-bezier(0.2, 0, 0, 1); }", "css");

        addMeta(m, 34, "用 Makefile 统一团队常用命令", "test:\n\t./mvnw test\nbuild:\n\t./mvnw -DskipTests package", "makefile");
        addMeta(m, 35, "终端环境十分钟初始化脚本", bashCode, "bash");
        addMeta(m, 36, "代码评审清单模板的迭代记录", yamlCode, "yaml");
        addMeta(m, 37, "自动化周报：从提交记录生成进展", "git log --since='7 days ago' --pretty='%h %s' > week.txt", "bash");
        addMeta(m, 38, "用一行脚本批量重命名截图", "find . -name '*.png' | while read f; do mv \"$f\" \"shot-$(date +%s)-$f\"; done", "bash");
        addMeta(m, 39, "本地开发环境的容器化一键启动", "services:\n  db:\n    image: mysql:8.0\n    ports:\n      - \"3306:3306\"", "yaml");
        addMeta(m, 40, "书签与资料库的整理方法", yamlCode, "yaml");

        addMeta(m, 41, "单元测试该测什么不该测什么", javaCode, "java");
        addMeta(m, 42, "契约测试在前后端联调中的价值", yamlCode, "yaml");
        addMeta(m, 43, "静态检查规则的取舍与落地", yamlCode, "yaml");
        addMeta(m, 44, "一次线上缺陷的复盘模板", yamlCode, "yaml");

        addMeta(m, 45, "每周精选：值得读的五篇工程文章", yamlCode, "yaml");
        addMeta(m, 46, "每周精选：深色模式专题合集", cssCode, "css");
        addMeta(m, 47, "每周精选：发布与稳定性合辑", "release:\n  window: 20:00-22:00\n  rollback: automatic", "yaml");
        addMeta(m, 48, "每周精选：前端性能优化清单", "const report = performance.getEntriesByType('navigation')[0];\nconsole.log(report.domContentLoadedEventEnd);", "javascript");
        return m;
    }

    private static void addMeta(Map<Long, String[]> map, long id, String title, String code, String lang) {
        map.put(id, new String[]{title, "围绕「" + title + "」的一次完整梳理，记录踩过的坑与可直接复用的做法。", lang, code});
    }

    private static String generateContent(String title, String lang, String code, String diagram, int readingMinutes) {
        String base = """
                ## 背景：%s

                在最近的迭代中，我们围绕「%s」做了一次完整的梳理，把过程里踩过的坑和可复用的做法记录下来，方便团队后续直接参考。

                ```%s
                %s
                ```

                > [!WARNING]
                > 踩坑提示：上线前先在预发环境验证一遍边界场景，避免把问题直接带到生产环境。

                ## 核心做法

                1. 明确目标与衡量指标，先写下「什么算完成」。
                2. 把重复步骤收敛成脚本或清单，降低人为失误。
                3. 每次改动都保留可回滚的路径，并记录验证结果。

                > [!TIP]
                > 建议：把这套做法沉淀进团队文档，下次遇到同类问题时直接复用。

                ![%s 示意图](/api/files/seed/%s)
                """.formatted(title, title, lang, code, title, diagram);
        return expandContent(base, readingMinutes, title, Math.floorMod(title.hashCode(), 100000));
    }

    private static CoverVariant variantFor(long id) {
        CoverVariant[] values = {CoverVariant.ORANGE, CoverVariant.CYAN, CoverVariant.DUSK};
        return values[(int) (id % values.length)];
    }

    private static String slugFor(String title, long id) {
        String hex = Integer.toHexString(title.hashCode()).replace("-", "");
        if (hex.length() < 6) {
            hex = (hex + "000000").substring(0, 6);
        }
        return "post-" + id + "-" + hex;
    }
}
