package com.stacknote.blog.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 新建/保存文章请求体。
 * 通过 setter 记录每个字段是否在 JSON 中出现，实现 PATCH 语义：
 * 缺省 = 不变；显式 null = 清空（对可空字段）。
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class PostSaveRequest {

    private String title;
    private boolean titlePresent;
    private String summary;
    private boolean summaryPresent;
    private String contentMd;
    private boolean contentMdPresent;
    private Long categoryId;
    private boolean categoryIdPresent;
    private Long subCategoryId;
    private boolean subCategoryIdPresent;
    private List<String> tags;
    private boolean tagsPresent;
    private String visibility;
    private boolean visibilityPresent;
    private String coverImageUrl;
    private boolean coverImageUrlPresent;
    private String coverVariant;
    private boolean coverVariantPresent;
    private String seoDescription;
    private boolean seoDescriptionPresent;
    private String slug;
    private boolean slugPresent;
    private OffsetDateTime publishAt;
    private boolean publishAtPresent;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; this.titlePresent = true; }
    public boolean isTitlePresent() { return titlePresent; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; this.summaryPresent = true; }
    public boolean isSummaryPresent() { return summaryPresent; }

    public String getContentMd() { return contentMd; }
    public void setContentMd(String contentMd) { this.contentMd = contentMd; this.contentMdPresent = true; }
    public boolean isContentMdPresent() { return contentMdPresent; }

    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; this.categoryIdPresent = true; }
    public boolean isCategoryIdPresent() { return categoryIdPresent; }

    public Long getSubCategoryId() { return subCategoryId; }
    public void setSubCategoryId(Long subCategoryId) { this.subCategoryId = subCategoryId; this.subCategoryIdPresent = true; }
    public boolean isSubCategoryIdPresent() { return subCategoryIdPresent; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; this.tagsPresent = true; }
    public boolean isTagsPresent() { return tagsPresent; }

    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; this.visibilityPresent = true; }
    public boolean isVisibilityPresent() { return visibilityPresent; }

    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; this.coverImageUrlPresent = true; }
    public boolean isCoverImageUrlPresent() { return coverImageUrlPresent; }

    public String getCoverVariant() { return coverVariant; }
    public void setCoverVariant(String coverVariant) { this.coverVariant = coverVariant; this.coverVariantPresent = true; }
    public boolean isCoverVariantPresent() { return coverVariantPresent; }

    public String getSeoDescription() { return seoDescription; }
    public void setSeoDescription(String seoDescription) { this.seoDescription = seoDescription; this.seoDescriptionPresent = true; }
    public boolean isSeoDescriptionPresent() { return seoDescriptionPresent; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; this.slugPresent = true; }
    public boolean isSlugPresent() { return slugPresent; }

    public OffsetDateTime getPublishAt() { return publishAt; }
    public void setPublishAt(OffsetDateTime publishAt) { this.publishAt = publishAt; this.publishAtPresent = true; }
    public boolean isPublishAtPresent() { return publishAtPresent; }
}
