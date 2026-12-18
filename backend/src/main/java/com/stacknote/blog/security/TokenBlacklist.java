package com.stacknote.blog.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.TimeUnit;

/**
 * 登出令牌黑名单（单实例内存实现，重启清空）
 */
@Component
public class TokenBlacklist {

    private final Cache<String, Instant> cache = Caffeine.newBuilder()
            .maximumSize(100_000)
            .expireAfterWrite(35, TimeUnit.DAYS)
            .build();

    public void revoke(String jti, Instant expiresAt) {
        if (jti != null && expiresAt != null && expiresAt.isAfter(Instant.now())) {
            cache.put(jti, expiresAt);
        }
    }

    public boolean isRevoked(String jti) {
        if (jti == null) {
            return false;
        }
        Instant exp = cache.getIfPresent(jti);
        return exp != null && exp.isAfter(Instant.now());
    }
}
