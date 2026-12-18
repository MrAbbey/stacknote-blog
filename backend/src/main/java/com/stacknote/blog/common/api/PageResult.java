package com.stacknote.blog.common.api;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * 统一分页结构：{ items, page, size, total, totalPages, hasNext }
 */
public record PageResult<T>(List<T> items, int page, int size, long total, int totalPages, boolean hasNext) {

    public static <T> PageResult<T> of(List<T> items, Page<?> page) {
        return new PageResult<>(items, page.getNumber() + 1, page.getSize(), page.getTotalElements(),
                page.getTotalPages(), page.hasNext());
    }

    public static <T> PageResult<T> of(Page<T> page) {
        return new PageResult<>(page.getContent(), page.getNumber() + 1, page.getSize(), page.getTotalElements(),
                page.getTotalPages(), page.hasNext());
    }
}
