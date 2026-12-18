package com.stacknote.blog.dto.response;

import java.util.List;

public record SearchResponse(
        String keyword,
        long tookMs,
        List<PostCardDto> items,
        int page,
        int size,
        long total,
        int totalPages,
        boolean hasNext,
        List<HotSearchDto> hotSearches,
        List<String> relatedSearches
) {
}
