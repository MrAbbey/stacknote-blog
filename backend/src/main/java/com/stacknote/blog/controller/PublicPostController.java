package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.common.api.PageResult;
import com.stacknote.blog.dto.response.PostCardDto;
import com.stacknote.blog.dto.response.PostDetailDto;
import com.stacknote.blog.security.AuthUser;
import com.stacknote.blog.service.PublicPostService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/public/posts")
@RequiredArgsConstructor
@Tag(name = "公开站-文章")
public class PublicPostController {

    private final PublicPostService publicPostService;

    @GetMapping
    @Operation(summary = "文章列表（最新/按专题/子分类/标签筛选，分页）")
    public ApiResponse<PageResult<PostCardDto>> list(@RequestParam(defaultValue = "1") int page,
                                                     @RequestParam(defaultValue = "6") int size,
                                                     @RequestParam(required = false) String topicSlug,
                                                     @RequestParam(required = false) String subCategorySlug,
                                                     @RequestParam(required = false) Long tagId,
                                                     @RequestParam(required = false) String sort) {
        return ApiResponse.ok(publicPostService.list(page, size, topicSlug, subCategorySlug, tagId, sort));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "文章详情（正文 Markdown、TOC、上下篇、相关文章、浏览计数）")
    public ApiResponse<PostDetailDto> detail(@PathVariable String slug,
                                             @AuthenticationPrincipal AuthUser authUser,
                                             HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip != null && !ip.isBlank()) {
            ip = ip.split(",")[0].trim();
        } else {
            ip = request.getRemoteAddr();
        }
        String ua = request.getHeader("User-Agent");
        Long viewerId = authUser == null ? null : authUser.id();
        return ApiResponse.ok(publicPostService.getDetail(slug, viewerId, ip, ua));
    }
}
