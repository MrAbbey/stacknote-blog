package com.stacknote.blog.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.OffsetDateTime;

/**
 * 发布请求体：publishAt 缺省 = 沿用文章当前 publishAt；显式 null = 清空定时；非空 = 设置定时时间。
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class PublishRequest {

    private OffsetDateTime publishAt;
    private boolean publishAtPresent;

    public OffsetDateTime getPublishAt() {
        return publishAt;
    }

    public void setPublishAt(OffsetDateTime publishAt) {
        this.publishAt = publishAt;
        this.publishAtPresent = true;
    }

    public boolean isPublishAtPresent() {
        return publishAtPresent;
    }
}
