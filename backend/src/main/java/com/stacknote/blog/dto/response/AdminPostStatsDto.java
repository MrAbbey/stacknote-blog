package com.stacknote.blog.dto.response;

public record AdminPostStatsDto(
        long total,
        long published,
        long draft,
        long reviewing,
        long scheduled,
        double publishedPercent,
        long totalChangeFromLastMonth
) {
}
