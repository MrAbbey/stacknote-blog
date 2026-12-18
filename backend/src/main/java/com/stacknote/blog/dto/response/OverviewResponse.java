package com.stacknote.blog.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record OverviewResponse(
        CurrentUserDto user,
        OffsetDateTime generatedAt,
        Metrics metrics,
        List<TrendPoint> readingTrend,
        List<CategoryShare> categoryDistribution,
        List<ActivityItem> recentActivities,
        Counts counts
) {

    public record Metrics(
            TotalViewsMetric totalViews,
            NewSubscribersMetric newSubscribers,
            MonthlyPublishedMetric monthlyPublished,
            AvgReadingTimeMetric avgReadingTime
    ) {
    }

    public record TotalViewsMetric(long value, Double changePercent, String changeLabel) {
    }

    public record NewSubscribersMetric(long value, Double changePercent, String changeLabel) {
    }

    public record MonthlyPublishedMetric(long value, int target, int completionPercent, String month, String changeLabel) {
    }

    public record AvgReadingTimeMetric(double value, String unit, Double changeMinutes, String changeLabel) {
    }

    public record TrendPoint(LocalDate date, long views) {
    }

    public record CategoryShare(Long categoryId, String name, String slug, long postCount, double percent) {
    }

    public record ActivityItem(String id, String type, Long postId, String postTitle, String message,
                               String badge, String badgeTone, OffsetDateTime occurredAt) {
    }

    public record Counts(long total, long published, long draft, long reviewing, long scheduled) {
    }
}
