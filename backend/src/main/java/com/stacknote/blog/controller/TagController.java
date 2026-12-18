package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.response.TagCountDto;
import com.stacknote.blog.service.PublicSiteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/public/tags")
@RequiredArgsConstructor
@Tag(name = "公开站-标签")
public class TagController {

    private final PublicSiteService publicSiteService;

    @GetMapping("/hot")
    @Operation(summary = "热门标签 Top N")
    public ApiResponse<Map<String, List<TagCountDto>>> hot(@RequestParam(defaultValue = "10") int limit) {
        return ApiResponse.ok(Map.of("items", publicSiteService.hotTags(limit)));
    }
}
