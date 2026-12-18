package com.stacknote.blog.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "stacknote.site")
public record SiteProperties(String name, String slogan, String description, String updateFrequency) {
}
