package com.stacknote.blog.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "stacknote.security.jwt")
public record JwtProperties(String issuer, String secret, long ttlSeconds, long rememberMeTtlSeconds) {
}
