package com.stacknote.blog.dto.response;

import com.stacknote.blog.common.api.PageResult;

import java.util.List;

public record HomeResponse(
        SiteInfoDto site,
        SiteStatsDto stats,
        PostCardDto featuredPost,
        PageResult<PostCardDto> latest,
        AuthorCardDto author,
        List<TagCountDto> hotTags
) {
}
