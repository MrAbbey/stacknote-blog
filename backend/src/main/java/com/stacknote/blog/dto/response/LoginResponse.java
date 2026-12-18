package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;

public record LoginResponse(
        String token,
        String tokenType,
        long expiresIn,
        OffsetDateTime expiresAt,
        CurrentUserDto user
) {
}
