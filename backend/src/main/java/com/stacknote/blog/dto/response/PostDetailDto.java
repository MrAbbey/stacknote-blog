package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

public record PostDetailDto(
        Long id,
        String title,
        String slug,
        String summary,
        String contentMd,
        List<TocItemDto> toc,
        String coverImageUrl,
        String coverVariant,
        CategoryRef category,
        CategoryRef subCategory,
        List<TagRef> tags,
        AuthorCardDto author,
        OffsetDateTime publishedAt,
        OffsetDateTime updatedAt,
        int readingTimeMinutes,
        int wordCount,
        long viewCount,
        PostSeoDto seo,
        PostRefDto prev,
        PostRefDto next,
        List<PostCardDto> relatedPosts
) {
}
