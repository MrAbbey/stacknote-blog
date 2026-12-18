package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.response.OverviewResponse;
import com.stacknote.blog.security.AuthUser;
import com.stacknote.blog.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/dashboard")
@RequiredArgsConstructor
@Tag(name = "作者后台-工作台")
@SecurityRequirement(name = "bearerAuth")
public class AdminDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/overview")
    @Operation(summary = "工作台概览（指标卡、阅读趋势、分类分布、最近动态、快捷入口计数）")
    public ApiResponse<OverviewResponse> overview(@AuthenticationPrincipal AuthUser authUser,
                                                  @RequestParam(defaultValue = "30") int days) {
        return ApiResponse.ok(dashboardService.overview(authUser, days));
    }
}
