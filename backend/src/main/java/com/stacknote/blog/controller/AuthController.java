package com.stacknote.blog.controller;

import com.stacknote.blog.common.api.ApiResponse;
import com.stacknote.blog.dto.request.LoginRequest;
import com.stacknote.blog.dto.response.CurrentUserDto;
import com.stacknote.blog.dto.response.LoginResponse;
import com.stacknote.blog.dto.response.LogoutResponse;
import com.stacknote.blog.security.AuthUser;
import com.stacknote.blog.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "认证")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "登录（邮箱+密码，支持记住我）")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok(authService.login(request));
    }

    @PostMapping("/logout")
    @Operation(summary = "登出（将令牌 jti 加入黑名单）")
    public ApiResponse<LogoutResponse> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ApiResponse.ok(authService.logout(authorization));
    }

    @GetMapping("/me")
    @Operation(summary = "获取当前登录用户")
    public ApiResponse<CurrentUserDto> me(@AuthenticationPrincipal AuthUser authUser) {
        return ApiResponse.ok(authService.me(authUser));
    }
}
