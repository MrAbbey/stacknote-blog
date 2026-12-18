package com.stacknote.blog.dto.response;

public record CurrentUserDto(
        Long id,
        String email,
        String displayName,
        String avatarUrl,
        String title,
        String bio,
        String role
) {
}
