package com.stacknote.blog.security;

/**
 * 认证主体（存放于 SecurityContext principal）
 */
public record AuthUser(Long id, String email, String role, String displayName) {

    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }
}
