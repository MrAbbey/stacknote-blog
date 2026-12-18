package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.common.api.PageResult;
import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.dto.request.PostSaveRequest;
import com.stacknote.blog.dto.request.PublishRequest;
import com.stacknote.blog.dto.response.AdminPostDetailDto;
import com.stacknote.blog.dto.response.AdminPostListItemDto;
import com.stacknote.blog.dto.response.AdminPostStatsDto;
import com.stacknote.blog.dto.response.DeleteResponse;
import com.stacknote.blog.security.AuthUser;
import com.stacknote.blog.service.AdminPostService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin/posts")
@RequiredArgsConstructor
@Tag(name = "作者后台-文章管理")
@SecurityRequirement(name = "bearerAuth")
public class AdminPostController {

    private final AdminPostService adminPostService;

    @GetMapping("/stats")
    @Operation(summary = "文章统计卡")
    public ApiResponse<AdminPostStatsDto> stats(@AuthenticationPrincipal AuthUser authUser) {
        return ApiResponse.ok(adminPostService.stats(authUser));
    }

    @GetMapping
    @Operation(summary = "文章列表（筛选、搜索、分页、排序）")
    public ApiResponse<PageResult<AdminPostListItemDto>> list(@AuthenticationPrincipal AuthUser authUser,
                                                              @RequestParam(defaultValue = "1") int page,
                                                              @RequestParam(defaultValue = "10") int size,
                                                              @RequestParam(required = false) String status,
                                                              @RequestParam(required = false) Long categoryId,
                                                              @RequestParam(required = false) String keyword,
                                                              @RequestParam(required = false) String sort) {
        return ApiResponse.ok(adminPostService.list(authUser, page, size, status, categoryId, keyword, sort));
    }

    @GetMapping("/export")
    @Operation(summary = "导出 CSV（UTF-8 BOM，按当前筛选导出全部匹配行）")
    public ResponseEntity<byte[]> export(@AuthenticationPrincipal AuthUser authUser,
                                         @RequestParam(required = false) String status,
                                         @RequestParam(required = false) Long categoryId,
                                         @RequestParam(required = false) String keyword,
                                         @RequestParam(required = false, defaultValue = "csv") String format) {
        if (format != null && !format.equalsIgnoreCase("csv")) {
            throw new BizException(ErrorCode.COMMON_BAD_REQUEST, "format 仅支持 csv");
        }
        byte[] body;
        try {
            body = adminPostService.exportCsv(authUser, status, categoryId, keyword);
        } catch (BizException e) {
            throw e;
        } catch (Exception e) {
            throw new BizException(ErrorCode.EXPORT_FAILED, "导出失败");
        }
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + AdminPostService.exportFileName() + "\"")
                .body(body);
    }

    @PostMapping
    @Operation(summary = "新建草稿")
    public ApiResponse<AdminPostDetailDto> create(@AuthenticationPrincipal AuthUser authUser,
                                                  @RequestBody(required = false) PostSaveRequest request) {
        return ApiResponse.ok(adminPostService.create(authUser, request));
    }

    @GetMapping("/{id}")
    @Operation(summary = "读取文章（编辑器加载）")
    public ApiResponse<AdminPostDetailDto> detail(@AuthenticationPrincipal AuthUser authUser, @PathVariable Long id) {
        return ApiResponse.ok(adminPostService.getDetail(authUser, id));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "保存草稿 / 自动保存 / 更新字段")
    public ApiResponse<AdminPostDetailDto> update(@AuthenticationPrincipal AuthUser authUser,
                                                  @PathVariable Long id,
                                                  @RequestParam(defaultValue = "MANUAL") String mode,
                                                  @RequestBody(required = false) PostSaveRequest request) {
        return ApiResponse.ok(adminPostService.update(authUser, id, request, mode));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除文章（物理删除）")
    public ApiResponse<DeleteResponse> delete(@AuthenticationPrincipal AuthUser authUser, @PathVariable Long id) {
        return ApiResponse.ok(adminPostService.delete(authUser, id));
    }

    @PostMapping("/{id}/publish")
    @Operation(summary = "发布（作者→提交审核；管理员→发布/审核通过/定时发布）")
    public ApiResponse<AdminPostDetailDto> publish(@AuthenticationPrincipal AuthUser authUser,
                                                   @PathVariable Long id,
                                                   @RequestBody(required = false) PublishRequest request) {
        return ApiResponse.ok(adminPostService.publish(authUser, id, request));
    }

    @PostMapping("/{id}/withdraw")
    @Operation(summary = "撤回审核（REVIEWING → DRAFT）")
    public ApiResponse<AdminPostDetailDto> withdraw(@AuthenticationPrincipal AuthUser authUser, @PathVariable Long id) {
        return ApiResponse.ok(adminPostService.withdraw(authUser, id));
    }

    @PostMapping("/{id}/unpublish")
    @Operation(summary = "撤回发布（PUBLISHED → DRAFT）")
    public ApiResponse<AdminPostDetailDto> unpublish(@AuthenticationPrincipal AuthUser authUser, @PathVariable Long id) {
        return ApiResponse.ok(adminPostService.unpublish(authUser, id));
    }
}
