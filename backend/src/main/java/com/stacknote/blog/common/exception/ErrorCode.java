package com.stacknote.blog.common.exception;

import org.springframework.http.HttpStatus;

/**
 * 错误码（对应《后端设计文档》§4.7）
 */
public enum ErrorCode {

    COMMON_BAD_REQUEST(HttpStatus.BAD_REQUEST, "请求参数错误"),
    COMMON_VALIDATION_FAILED(HttpStatus.UNPROCESSABLE_ENTITY, "参数校验失败"),
    COMMON_NOT_FOUND(HttpStatus.NOT_FOUND, "资源不存在"),
    COMMON_METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "请求方法不支持"),
    COMMON_CONFLICT(HttpStatus.CONFLICT, "状态冲突"),
    COMMON_PAYLOAD_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "请求体过大"),
    COMMON_UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "不支持的媒体类型"),
    COMMON_INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "服务器内部错误"),

    AUTH_INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "邮箱或密码错误"),
    AUTH_ACCOUNT_DISABLED(HttpStatus.FORBIDDEN, "账号已被禁用"),
    AUTH_TOKEN_MISSING(HttpStatus.UNAUTHORIZED, "未登录或缺少访问令牌"),
    AUTH_TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "登录已过期，请重新登录"),
    AUTH_TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "无效的访问令牌"),
    AUTH_TOKEN_REVOKED(HttpStatus.UNAUTHORIZED, "登录已失效，请重新登录"),
    AUTH_FORBIDDEN(HttpStatus.FORBIDDEN, "无权访问该资源"),

    ARTICLE_NOT_FOUND(HttpStatus.NOT_FOUND, "文章不存在"),
    ARTICLE_SLUG_CONFLICT(HttpStatus.CONFLICT, "URL Slug 已被占用"),
    ARTICLE_INVALID_STATUS_TRANSITION(HttpStatus.CONFLICT, "当前状态不允许该操作"),
    ARTICLE_TITLE_REQUIRED(HttpStatus.UNPROCESSABLE_ENTITY, "请填写文章标题"),
    ARTICLE_CONTENT_REQUIRED(HttpStatus.UNPROCESSABLE_ENTITY, "请填写文章正文"),
    ARTICLE_CATEGORY_REQUIRED(HttpStatus.UNPROCESSABLE_ENTITY, "请选择文章分类"),
    ARTICLE_SUBCATEGORY_INVALID(HttpStatus.UNPROCESSABLE_ENTITY, "子分类不属于所选专题"),
    ARTICLE_SCHEDULE_TIME_INVALID(HttpStatus.UNPROCESSABLE_ENTITY, "定时发布时间必须晚于当前时间"),

    CATEGORY_NOT_FOUND(HttpStatus.NOT_FOUND, "分类不存在"),
    TOPIC_NOT_FOUND(HttpStatus.NOT_FOUND, "专题不存在"),

    SUBSCRIPTION_INVALID_EMAIL(HttpStatus.UNPROCESSABLE_ENTITY, "邮箱格式不正确"),
    SUBSCRIPTION_TOPIC_INVALID(HttpStatus.UNPROCESSABLE_ENTITY, "请选择一级专题进行订阅"),

    SEARCH_KEYWORD_REQUIRED(HttpStatus.UNPROCESSABLE_ENTITY, "请输入搜索关键词"),

    UPLOAD_FILE_EMPTY(HttpStatus.BAD_REQUEST, "请选择要上传的文件"),
    UPLOAD_FILE_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "图片大小不能超过 5MB"),
    UPLOAD_UNSUPPORTED_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "仅支持 JPG、PNG、WebP、GIF 图片"),
    UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "图片保存失败"),

    FILE_NOT_FOUND(HttpStatus.NOT_FOUND, "文件不存在"),
    EXPORT_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "导出失败");

    private final HttpStatus httpStatus;
    private final String defaultMessage;

    ErrorCode(HttpStatus httpStatus, String defaultMessage) {
        this.httpStatus = httpStatus;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }
}
