package com.stacknote.blog.dto.response;

public record AuthorCardDto(Long id, String displayName, String avatarUrl, String title, String bio, long postCount) {
}
