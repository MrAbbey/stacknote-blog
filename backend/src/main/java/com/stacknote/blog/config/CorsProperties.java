package com.stacknote.blog.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "stacknote.cors")
public record CorsProperties(List<String> allowedOrigins) {
}
