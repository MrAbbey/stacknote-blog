package com.stacknote.blog.dto.response;

public record UploadResponse(String url, String fileName, long size, String contentType, Integer width, Integer height) {
}
