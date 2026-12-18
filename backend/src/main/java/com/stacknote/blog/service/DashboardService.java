package com.stacknote.blog.service;

import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.config.DashboardProperties;
import com.stacknote.blog.domain.entity.Category;
import com.stacknote.blog.domain.entity.PostActivity;
import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.dto.response.AdminPostStatsDto;
import com.stacknote.blog.dto.response.CurrentUserDto;
import com.stacknote.blog.dto.response.OverviewResponse;
import com.stacknote.blog.repository.*;
import com.stacknote.blog.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final PostRepository postRepository;
    private final PostDailyStatRepository dailyStatRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PostActivityRepository activityRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final AdminPostService adminPostService;
    private final DashboardProperties dashboardProperties;

    @Transactional(readOnly = true)
    public OverviewResponse overview(AuthUser authUser, int daysParam) {
        int days = daysParam < 7 || daysParam > 90 ? 30 : daysParam;
        Long authorId = authUser.isAdmin() ? null : authUser.id();
        LocalDateTime now = TimeUtils.nowLocal();
        LocalDate today = now.toLocalDate();

        User currentUser = userRepository.findById(authUser.id()).orElseThrow();
        CurrentUserDto userDto = DtoMapper.currentUser(currentUser);

        // ---------- 指标 ----------
        long totalViews = postRepository.sumViewCount(authorId);
        LocalDate monthStartDate = today.withDayOfMonth(1);
        LocalDate lastMonthStartDate = monthStartDate.minusMonths(1);
        long thisMonthViews = sumDaily(authorId, monthStartDate, today);
        int elapsedDays = today.getDayOfMonth();
        LocalDate lastMonthSameEnd = lastMonthStartDate.plusDays(elapsedDays - 1L);
        LocalDate lastMonthEnd = lastMonthStartDate.plusMonths(1).minusDays(1);
        if (lastMonthSameEnd.isAfter(lastMonthEnd)) {
            lastMonthSameEnd = lastMonthEnd;
        }
        long lastMonthViews = sumDaily(authorId, lastMonthStartDate, lastMonthSameEnd);
        Double totalViewsChange = percentChange(thisMonthViews, lastMonthViews);

        LocalDateTime cur30From = now.minusDays(30);
        LocalDateTime prev60From = now.minusDays(60);
        long newSubs = subscriptionRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(cur30From, now.plusSeconds(1));
        long prevSubs = subscriptionRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(prev60From, cur30From);
        Double newSubsChange = percentChange(newSubs, prevSubs);

        LocalDateTime monthStart = monthStartDate.atStartOfDay();
        LocalDateTime nextMonthStart = monthStart.plusMonths(1);
        LocalDateTime lastMonthStart = monthStart.minusMonths(1);
        long monthlyPublished = postRepository.countPublishedBetween(
                com.stacknote.blog.domain.enums.PostStatus.PUBLISHED, monthStart, nextMonthStart, authorId);
        int target = Math.max(1, dashboardProperties.monthlyPublishTarget());
        int completion = (int) Math.min(100, Math.round(monthlyPublished * 100.0 / target));

        Double avgAllRaw = postRepository.avgReadingTimePublished(
                com.stacknote.blog.domain.enums.PostStatus.PUBLISHED, authorId);
        double avgReading = avgAllRaw == null ? 0.0 : round1(avgAllRaw);
        Double thisMonthAvg = postRepository.avgReadingTimePublishedBetween(
                com.stacknote.blog.domain.enums.PostStatus.PUBLISHED, monthStart, nextMonthStart, authorId);
        Double lastMonthAvg = postRepository.avgReadingTimePublishedBetween(
                com.stacknote.blog.domain.enums.PostStatus.PUBLISHED, lastMonthStart, monthStart, authorId);
        Double changeMinutes = (thisMonthAvg != null && lastMonthAvg != null) ? round1(thisMonthAvg - lastMonthAvg) : null;

        OverviewResponse.Metrics metrics = new OverviewResponse.Metrics(
                new OverviewResponse.TotalViewsMetric(totalViews, totalViewsChange, "较上月"),
                new OverviewResponse.NewSubscribersMetric(newSubs, newSubsChange, "较上月"),
                new OverviewResponse.MonthlyPublishedMetric(monthlyPublished, target, completion,
                        String.format("%04d-%02d", today.getYear(), today.getMonthValue()), "本月"),
                new OverviewResponse.AvgReadingTimeMetric(avgReading, "min", changeMinutes, "较上月")
        );

        // ---------- 阅读趋势 ----------
        LocalDate trendFrom = today.minusDays(days - 1L);
        List<Object[]> trendRows = authorId == null
                ? dailyStatRepository.sumDailyViews(trendFrom, today)
                : dailyStatRepository.sumDailyViewsByAuthor(trendFrom, today, authorId);
        Map<LocalDate, Long> trendMap = new HashMap<>();
        for (Object[] row : trendRows) {
            LocalDate d = toLocalDate(row[0]);
            if (d != null) {
                trendMap.put(d, ((Number) row[1]).longValue());
            }
        }
        List<OverviewResponse.TrendPoint> readingTrend = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            LocalDate d = trendFrom.plusDays(i);
            readingTrend.add(new OverviewResponse.TrendPoint(d, trendMap.getOrDefault(d, 0L)));
        }

        // ---------- 分类分布 ----------
        List<OverviewResponse.CategoryShare> distribution = buildCategoryDistribution(authorId);

        // ---------- 最近动态 ----------
        List<OverviewResponse.ActivityItem> recentActivities = buildRecentActivities(authorId, now);

        // ---------- 计数 ----------
        AdminPostStatsDto stats = adminPostService.stats(authUser);
        OverviewResponse.Counts counts = new OverviewResponse.Counts(
                stats.total(), stats.published(), stats.draft(), stats.reviewing(), stats.scheduled());

        return new OverviewResponse(userDto, TimeUtils.now(), metrics, readingTrend, distribution, recentActivities, counts);
    }

    private long sumDaily(Long authorId, LocalDate from, LocalDate to) {
        if (to.isBefore(from)) {
            return 0;
        }
        List<Object[]> rows = authorId == null
                ? dailyStatRepository.sumDailyViews(from, to)
                : dailyStatRepository.sumDailyViewsByAuthor(from, to, authorId);
        long total = 0;
        for (Object[] row : rows) {
            total += ((Number) row[1]).longValue();
        }
        return total;
    }

    private List<OverviewResponse.CategoryShare> buildCategoryDistribution(Long authorId) {
        List<Object[]> rows = postRepository.countByCategoryForAuthor(authorId);
        Map<Long, Long> countMap = new HashMap<>();
        long total = 0;
        long uncategorized = 0;
        for (Object[] row : rows) {
            long cnt = ((Number) row[1]).longValue();
            total += cnt;
            if (row[0] == null) {
                uncategorized += cnt;
            } else {
                countMap.put(((Number) row[0]).longValue(), cnt);
            }
        }
        if (total == 0) {
            return List.of();
        }
        List<Category> topics = categoryRepository.findByParentIdIsNullOrderBySortOrderAscIdAsc();
        List<Category> present = new ArrayList<>();
        for (Category c : topics) {
            if (countMap.getOrDefault(c.getId(), 0L) > 0) {
                present.add(c);
            }
        }
        // 按文章数降序，稳定排序保留 sortOrder 顺序
        present.sort((a, b) -> Long.compare(countMap.get(b.getId()), countMap.get(a.getId())));

        List<OverviewResponse.CategoryShare> result = new ArrayList<>();
        long topSum = 0;
        for (int i = 0; i < present.size(); i++) {
            Category c = present.get(i);
            long cnt = countMap.get(c.getId());
            if (i < 4) {
                result.add(new OverviewResponse.CategoryShare(c.getId(), c.getName(), c.getSlug(), cnt, round1(cnt * 100.0 / total)));
                topSum += cnt;
            }
        }
        long other = total - topSum; // 含第 5 名及未分类
        if (other > 0) {
            result.add(new OverviewResponse.CategoryShare(null, "其他", null, other, round1(other * 100.0 / total)));
        }
        return result;
    }

    private List<OverviewResponse.ActivityItem> buildRecentActivities(Long authorId, LocalDateTime now) {
        List<PostActivity> activities = authorId == null
                ? activityRepository.findAllByOrderByOccurredAtDescIdDesc(PageRequest.of(0, 10))
                : activityRepository.findByUserIdOrderByOccurredAtDescIdDesc(authorId, PageRequest.of(0, 10));
        List<OverviewResponse.ActivityItem> items = new ArrayList<>();
        for (PostActivity a : activities) {
            items.add(new OverviewResponse.ActivityItem(
                    "act-" + a.getId(), a.getType(), a.getPostId(), a.getPostTitle(),
                    a.getMessage(), a.getBadge(), a.getBadgeTone(), TimeUtils.toOffset(a.getOccurredAt())));
        }
        // 订阅按日聚合合成条目：仅取前日及更早的最近一天，避免挤掉当天的文章动态
        LocalDate maxSubDate = now.toLocalDate().minusDays(2);
        List<Object[]> dailySubs = subscriptionRepository.recentDailyCounts(now.minusDays(30), 5);
        for (Object[] row : dailySubs) {
            LocalDate d = toLocalDate(row[0]);
            if (d == null || d.isAfter(maxSubDate)) {
                continue;
            }
            long cnt = ((Number) row[1]).longValue();
            OffsetDateTime occurred = d.atTime(23, 59, 59).atOffset(TimeUtils.OFFSET);
            items.add(new OverviewResponse.ActivityItem(
                    "sub-" + d, "SUBSCRIPTIONS_ADDED", null, null,
                    "新增订阅 " + cnt + " 人", "订阅", "info", occurred));
            break;
        }
        items.sort(Comparator.comparing(OverviewResponse.ActivityItem::occurredAt,
                Comparator.nullsLast(Comparator.reverseOrder())));
        return items.size() > 5 ? new ArrayList<>(items.subList(0, 5)) : items;
    }

    private static LocalDate toLocalDate(Object v) {
        if (v == null) {
            return null;
        }
        if (v instanceof LocalDate ld) {
            return ld;
        }
        if (v instanceof java.sql.Date d) {
            return d.toLocalDate();
        }
        if (v instanceof java.sql.Timestamp ts) {
            return ts.toLocalDateTime().toLocalDate();
        }
        return LocalDate.parse(v.toString().substring(0, 10));
    }

    private static Double percentChange(long current, long previous) {
        if (previous <= 0) {
            return null;
        }
        return round1((current - previous) * 100.0 / previous);
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
