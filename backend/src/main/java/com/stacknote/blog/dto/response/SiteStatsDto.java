package com.stacknote.blog.dto.response;

public record SiteStatsDto(long postCount, long topicCount, long categoryCount, String updateFrequency) {
}
