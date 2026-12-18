package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;

public record PostCardDto(
        Long id,
        String title,
        String slug,
        String summary,
        String coverImageUrl,
        String coverVariant,
        CategoryRef category,
        CategoryRef subCategory,
        AuthorRef author,
        OffsetDateTime publishedAt,
        int readingTimeMinutes
) {
}
