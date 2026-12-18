package com.stacknote.blog.dto.response;

import java.time.OffsetDateTime;

public record SubscriptionResponse(
        Long id,
        String email,
        String type,
        CategoryRef topic,
        boolean alreadySubscribed,
        OffsetDateTime subscribedAt
) {
}
