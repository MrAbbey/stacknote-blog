package com.stacknote.blog.common.api;

import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.common.exception.ErrorCode;

import java.time.OffsetDateTime;

/**
 * 统一响应包装：{ code, message, data, timestamp }
 */
public record ApiResponse<T>(String code, String message, T data, OffsetDateTime timestamp) {

    public static final String OK_CODE = "OK";

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(OK_CODE, "success", data, TimeUtils.now());
    }

    public static <T> ApiResponse<T> error(ErrorCode errorCode, String message, T data) {
        return new ApiResponse<>(errorCode.name(), message == null ? errorCode.getDefaultMessage() : message, data, TimeUtils.now());
    }

    public static <T> ApiResponse<T> error(ErrorCode errorCode, String message) {
        return error(errorCode, message, null);
    }

    public static <T> ApiResponse<T> error(ErrorCode errorCode) {
        return error(errorCode, errorCode.getDefaultMessage(), null);
    }
}
