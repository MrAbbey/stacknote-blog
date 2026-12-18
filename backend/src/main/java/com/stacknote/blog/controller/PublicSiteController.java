package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.response.HomeResponse;
import com.stacknote.blog.dto.response.SiteResponse;
import com.stacknote.blog.service.PublicSiteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/public")
@RequiredArgsConstructor
@Tag(name = "公开站-站点与首页")
public class PublicSiteController {

    private final PublicSiteService publicSiteService;

    @GetMapping("/site")
    @Operation(summary = "站点基本信息与统计")
    public ApiResponse<SiteResponse> site() {
        return ApiResponse.ok(publicSiteService.getSite());
    }

    @GetMapping("/home")
    @Operation(summary = "首页聚合数据")
    public ApiResponse<HomeResponse> home(@RequestParam(defaultValue = "1") int page,
                                          @RequestParam(defaultValue = "3") int size) {
        return ApiResponse.ok(publicSiteService.getHome(page, size));
    }
}
