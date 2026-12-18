package com.stacknote.blog.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "stacknote.dashboard")
public record DashboardProperties(int monthlyPublishTarget) {
}
