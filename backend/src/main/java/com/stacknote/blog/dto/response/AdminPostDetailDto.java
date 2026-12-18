package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

public record AdminPostDetailDto(
        Long id,
        String title,
        String slug,
        String summary,
        String contentMd,
        String status,
        String displayStatus,
        Long categoryId,
        Long subCategoryId,
        CategoryRef category,
        CategoryRef subCategory,
        List<TagRef> tags,
        String visibility,
        String coverImageUrl,
        String coverVariant,
        String seoDescription,
        OffsetDateTime publishAt,
        OffsetDateTime publishedAt,
        OffsetDateTime submittedAt,
        int wordCount,
        int readingTimeMinutes,
        long viewCount,
        AuthorRef author,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        String savedMode,
        OffsetDateTime savedAt
) {
}
