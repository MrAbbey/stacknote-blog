package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

public record TopicDto(
        Long id,
        String name,
        String slug,
        String description,
        String accentColor,
        long postCount,
        OffsetDateTime updatedAt,
        List<SubCategoryDto> subCategories
) {
}
