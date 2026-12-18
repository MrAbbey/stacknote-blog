package com.stacknote.blog.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "stacknote.upload")
public record UploadProperties(String dir, long maxSizeBytes, long contentMaxAgeSeconds) {
}
