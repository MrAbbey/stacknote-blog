package com.stacknote.blog.dto.response;

public record SiteResponse(String name, String slogan, String description, SiteStatsDto stats) {
}
