package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

public record AdminPostListItemDto(
        Long id,
        String title,
        String slug,
        String summary,
        String status,
        String displayStatus,
        CategoryRef category,
        CategoryRef subCategory,
        List<TagRef> tags,
        AuthorRef author,
        String coverImageUrl,
        String coverVariant,
        String visibility,
        long viewCount,
        int readingTimeMinutes,
        int wordCount,
        OffsetDateTime publishAt,
        OffsetDateTime publishedAt,
        OffsetDateTime submittedAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
