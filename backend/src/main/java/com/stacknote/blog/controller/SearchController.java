package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.response.HotSearchDto;
import com.stacknote.blog.dto.response.SearchResponse;
import com.stacknote.blog.service.SearchService;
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
@RequestMapping("/public/search")
@RequiredArgsConstructor
@Tag(name = "公开站-搜索")
public class SearchController {

    private final SearchService searchService;

    @GetMapping
    @Operation(summary = "关键词搜索（分页、用时、热门搜索、相关搜索）")
    public ApiResponse<SearchResponse> search(@RequestParam(required = false) String q,
                                              @RequestParam(defaultValue = "1") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(searchService.search(q, page, size));
    }

    @GetMapping("/hot")
    @Operation(summary = "热门搜索 Top N")
    public ApiResponse<Map<String, List<HotSearchDto>>> hot(@RequestParam(defaultValue = "5") int limit) {
        return ApiResponse.ok(Map.of("items", searchService.hot(limit)));
    }
}
