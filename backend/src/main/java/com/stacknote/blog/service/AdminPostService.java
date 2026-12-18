package com.stacknote.blog.service;

import com.stacknote.blog.common.api.PageResult;
import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.MarkdownUtils;
import com.stacknote.blog.common.util.SlugUtils;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Category;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.Tag;
import com.stacknote.blog.domain.entity.User;
import com.stacknote.blog.domain.enums.CoverVariant;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;
import com.stacknote.blog.dto.request.PostSaveRequest;
import com.stacknote.blog.dto.request.PublishRequest;
import com.stacknote.blog.dto.response.*;
import com.stacknote.blog.repository.CategoryRepository;
import com.stacknote.blog.repository.PostRepository;
import com.stacknote.blog.repository.PostSpecifications;
import com.stacknote.blog.repository.TagRepository;
import com.stacknote.blog.repository.UserRepository;
import com.stacknote.blog.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminPostService {

    private static final DateTimeFormatter CSV_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final int MAX_TAGS = 5;

    private final PostRepository postRepository;
    private final CategoryRepository categoryRepository;
    private final TagRepository tagRepository;
    private final UserRepository userRepository;
    private final ActivityService activityService;

    // ==================== 统计 ====================

    @Transactional(readOnly = true)
    public AdminPostStatsDto stats(AuthUser user) {
        Long authorId = user.isAdmin() ? null : user.id();
        Specification<Post> base = scope(authorId);
        long total = postRepository.count(base);
        long published = postRepository.count(base.and(PostSpecifications.displayStatusFilter("PUBLISHED")));
        long scheduled = postRepository.count(base.and(PostSpecifications.displayStatusFilter("SCHEDULED")));
        long draft = postRepository.count(base.and(PostSpecifications.displayStatusFilter("DRAFT")));
        long reviewing = postRepository.count(base.and(PostSpecifications.displayStatusFilter("REVIEWING")));
        long publishedIncludingScheduled = postRepository.count(base.and(PostSpecifications.displayStatusFilter("PUBLISHED")))
                + scheduled;
        double percent = total == 0 ? 0.0 : round1(publishedIncludingScheduled * 100.0 / total);
        LocalDateTime monthStart = TimeUtils.today().withDayOfMonth(1).atStartOfDay();
        long thisMonthCreated = postRepository.count(base.and((root, query, cb) ->
                cb.greaterThanOrEqualTo(root.get("createdAt"), monthStart)));
        return new AdminPostStatsDto(total, publishedIncludingScheduled, draft, reviewing, scheduled, percent, thisMonthCreated);
    }

    // ==================== 列表 ====================

    @Transactional(readOnly = true)
    public PageResult<AdminPostListItemDto> list(AuthUser user, int page, int size, String status, Long categoryId,
                                                 String keyword, String sort) {
        int p = Math.max(1, page);
        int s = Math.min(Math.max(1, size), 50);
        Specification<Post> spec = buildAdminSpec(user, status, categoryId, keyword);
        Sort sortObj = parseSort(sort);
        Page<Post> result = postRepository.findAll(spec, PageRequest.of(p - 1, s, sortObj));
        List<AdminPostListItemDto> items = result.getContent().stream().map(DtoMapper::adminListItem).toList();
        return PageResult.of(items, result);
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id"));
        }
        return switch (sort.trim()) {
            case "updatedAt,asc" -> Sort.by(Sort.Order.asc("updatedAt"), Sort.Order.asc("id"));
            case "publishedAt,desc" -> Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.desc("id"));
            case "viewCount,desc" -> Sort.by(Sort.Order.desc("viewCount"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id"));
        };
    }

    private Specification<Post> buildAdminSpec(AuthUser user, String status, Long categoryId, String keyword) {
        Long authorId = user.isAdmin() ? null : user.id();
        Specification<Post> spec = scope(authorId);
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            try {
                Specification<Post> statusSpec = PostSpecifications.displayStatusFilter(status);
                if (statusSpec != null) {
                    spec = spec.and(statusSpec);
                }
            } catch (IllegalArgumentException e) {
                throw new BizException(ErrorCode.COMMON_BAD_REQUEST, "status 参数不合法");
            }
        }
        if (categoryId != null) {
            Optional<Category> catOpt = categoryRepository.findById(categoryId);
            if (catOpt.isEmpty()) {
                spec = spec.and((root, query, cb) -> cb.disjunction());
            } else if (catOpt.get().getParentId() == null) {
                spec = spec.and(PostSpecifications.categoryIdEquals(categoryId));
            } else {
                spec = spec.and(PostSpecifications.subCategoryIdEquals(categoryId));
            }
        }
        if (keyword != null && !keyword.isBlank()) {
            spec = spec.and(PostSpecifications.keyword(keyword));
        }
        return spec;
    }

    // ==================== 新建 ====================

    @Transactional
    public AdminPostDetailDto create(AuthUser user, PostSaveRequest request) {
        User author = userRepository.findById(user.id())
                .orElseThrow(() -> new BizException(ErrorCode.AUTH_TOKEN_INVALID));
        Post post = new Post();
        post.setAuthor(author);
        post.setTitle("");
        post.setContentMd("");
        post.setStatus(PostStatus.DRAFT);
        post.setVisibility(PostVisibility.PUBLIC);
        post.setCoverVariant(CoverVariant.ORANGE);
        applyRequest(post, request == null ? new PostSaveRequest() : request);
        ensureSlugAndMetrics(post);
        post = postRepository.saveAndFlush(post);
        return DtoMapper.adminDetail(post, null, null);
    }

    // ==================== 读取 / 保存 / 删除 ====================

    @Transactional(readOnly = true)
    public AdminPostDetailDto getDetail(AuthUser user, Long id) {
        Post post = findPost(id);
        checkPermission(user, post);
        return DtoMapper.adminDetail(post, null, null);
    }

    @Transactional
    public AdminPostDetailDto update(AuthUser user, Long id, PostSaveRequest request, String mode) {
        Post post = findPost(id);
        checkPermission(user, post);
        applyRequest(post, request == null ? new PostSaveRequest() : request);
        ensureSlugAndMetrics(post);
        post = postRepository.saveAndFlush(post);

        boolean autosave = "AUTOSAVE".equalsIgnoreCase(mode);
        if (autosave) {
            activityService.recordAutosave(user.id(), post);
        } else {
            activityService.record(user.id(), post, "DRAFT_SAVED", "草稿", "neutral",
                    "「" + ActivityService.displayTitle(post) + "」存为草稿");
        }
        return DtoMapper.adminDetail(post, autosave ? "AUTOSAVE" : "MANUAL", TimeUtils.now());
    }

    @Transactional
    public DeleteResponse delete(AuthUser user, Long id) {
        Post post = findPost(id);
        checkPermission(user, post);
        postRepository.delete(post);
        postRepository.flush();
        return new DeleteResponse(true, id);
    }

    // ==================== 状态流转 ====================

    @Transactional
    public AdminPostDetailDto publish(AuthUser user, Long id, PublishRequest request) {
        Post post = findPost(id);
        checkPermission(user, post);
        LocalDateTime now = TimeUtils.nowLocal();

        if (request != null && request.isPublishAtPresent()) {
            if (request.getPublishAt() == null) {
                post.setPublishAt(null);
            } else {
                LocalDateTime at = TimeUtils.toLocal(request.getPublishAt());
                if (!at.isAfter(now)) {
                    throw new BizException(ErrorCode.ARTICLE_SCHEDULE_TIME_INVALID, "定时发布时间必须晚于当前时间");
                }
                post.setPublishAt(at);
            }
        }

        validateForPublish(post);
        if (post.getSummary() == null || post.getSummary().isBlank()) {
            String auto = MarkdownUtils.autoSummary(post.getContentMd(), 80);
            if (auto != null) {
                post.setSummary(auto);
            }
        }
        ensureSlugAndMetrics(post);

        if (!user.isAdmin()) {
            // 普通作者：草稿 -> 审核中；其余状态幂等返回
            if (post.getStatus() == PostStatus.DRAFT) {
                post.setStatus(PostStatus.REVIEWING);
                post.setSubmittedAt(now);
                post = postRepository.saveAndFlush(post);
                activityService.record(user.id(), post, "SUBMITTED_REVIEW", "审核中", "warning",
                        "「" + ActivityService.displayTitle(post) + "」提交审核");
            } else {
                post = postRepository.saveAndFlush(post);
            }
            return DtoMapper.adminDetail(post, null, null);
        }

        // 管理员：审核通过并发布（或定时发布）
        if (post.getStatus() == PostStatus.PUBLISHED) {
            post = postRepository.saveAndFlush(post);
            return DtoMapper.adminDetail(post, null, null);
        }
        if (post.getPublishAt() != null && post.getPublishAt().isAfter(now)) {
            post.setStatus(PostStatus.PUBLISHED);
            post.setPublishedAt(null);
            post = postRepository.saveAndFlush(post);
            activityService.record(user.id(), post, "SCHEDULED", "定时发布", "info",
                    "「" + ActivityService.displayTitle(post) + "」已设置定时发布");
        } else {
            post.setStatus(PostStatus.PUBLISHED);
            post.setPublishedAt(now);
            post.setPublishAt(now);
            post = postRepository.saveAndFlush(post);
            activityService.record(user.id(), post, "PUBLISHED", "已发布", "success",
                    "「" + ActivityService.displayTitle(post) + "」发布成功");
        }
        return DtoMapper.adminDetail(post, null, null);
    }

    @Transactional
    public AdminPostDetailDto withdraw(AuthUser user, Long id) {
        Post post = findPost(id);
        checkPermission(user, post);
        if (post.getStatus() != PostStatus.REVIEWING) {
            throw new BizException(ErrorCode.ARTICLE_INVALID_STATUS_TRANSITION, "当前状态不允许该操作");
        }
        post.setStatus(PostStatus.DRAFT);
        post = postRepository.saveAndFlush(post);
        activityService.record(user.id(), post, "WITHDRAWN", "草稿", "neutral",
                "「" + ActivityService.displayTitle(post) + "」撤回审核");
        return DtoMapper.adminDetail(post, null, null);
    }

    @Transactional
    public AdminPostDetailDto unpublish(AuthUser user, Long id) {
        Post post = findPost(id);
        checkPermission(user, post);
        if (post.getStatus() != PostStatus.PUBLISHED) {
            throw new BizException(ErrorCode.ARTICLE_INVALID_STATUS_TRANSITION, "当前状态不允许该操作");
        }
        post.setStatus(PostStatus.DRAFT);
        post.setPublishedAt(null);
        post.setPublishAt(null);
        post = postRepository.saveAndFlush(post);
        activityService.record(user.id(), post, "UNPUBLISHED", "草稿", "neutral",
                "「" + ActivityService.displayTitle(post) + "」撤回发布");
        return DtoMapper.adminDetail(post, null, null);
    }

    // ==================== 导出 CSV ====================

    @Transactional(readOnly = true)
    public byte[] exportCsv(AuthUser user, String status, Long categoryId, String keyword) {
        Specification<Post> spec = buildAdminSpec(user, status, categoryId, keyword);
        List<Post> posts = postRepository.findAll(spec,
                Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id")));
        StringBuilder sb = new StringBuilder();
        sb.append('﻿');
        sb.append("ID,标题,摘要,专题,子分类,状态,可见性,标签,作者,阅读量,字数,预计阅读时长(分钟),创建时间,更新时间,发布时间,定时发布时间,Slug\r\n");
        for (Post p : posts) {
            String categoryName = p.getCategory() == null ? "" : p.getCategory().getName();
            String subName = p.getSubCategory() == null ? "" : p.getSubCategory().getName();
            String tags = p.getTags().stream().map(Tag::getName).collect(Collectors.joining("|"));
            String author = p.getAuthor() == null ? "" : p.getAuthor().getDisplayName();
            sb.append(escapeCsv(String.valueOf(p.getId()))).append(',')
                    .append(escapeCsv(p.getTitle())).append(',')
                    .append(escapeCsv(p.getSummary())).append(',')
                    .append(escapeCsv(categoryName)).append(',')
                    .append(escapeCsv(subName)).append(',')
                    .append(escapeCsv(statusLabel(DtoMapper.displayStatus(p)))).append(',')
                    .append(escapeCsv(p.getVisibility() == PostVisibility.PUBLIC ? "公开" : "私密")).append(',')
                    .append(escapeCsv(tags)).append(',')
                    .append(escapeCsv(author)).append(',')
                    .append(p.getViewCount()).append(',')
                    .append(p.getWordCount()).append(',')
                    .append(p.getReadingTimeMinutes()).append(',')
                    .append(escapeCsv(formatTime(p.getCreatedAt()))).append(',')
                    .append(escapeCsv(formatTime(p.getUpdatedAt()))).append(',')
                    .append(escapeCsv(formatTime(p.getPublishedAt()))).append(',')
                    .append(escapeCsv(formatTime(p.getPublishAt()))).append(',')
                    .append(escapeCsv(p.getSlug())).append("\r\n");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String statusLabel(String displayStatus) {
        return switch (displayStatus) {
            case "DRAFT" -> "草稿";
            case "REVIEWING" -> "审核中";
            case "SCHEDULED" -> "定时发布";
            case "PUBLISHED" -> "已发布";
            default -> displayStatus;
        };
    }

    private static String formatTime(LocalDateTime ldt) {
        return ldt == null ? "" : CSV_TIME.format(ldt);
    }

    private static String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        if (value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    public static String exportFileName() {
        return "stacknote-posts-" + TimeUtils.basicDate(LocalDate.now(TimeUtils.ZONE)) + ".csv";
    }

    // ==================== 内部逻辑 ====================

    private Post findPost(Long id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new BizException(ErrorCode.ARTICLE_NOT_FOUND, "文章不存在"));
    }

    private void checkPermission(AuthUser user, Post post) {
        if (!user.isAdmin() && !post.getAuthor().getId().equals(user.id())) {
            throw new BizException(ErrorCode.AUTH_FORBIDDEN, "无权访问该资源");
        }
    }

    private static Specification<Post> scope(Long authorId) {
        return authorId == null ? PostSpecifications.all() : PostSpecifications.authorIdEquals(authorId);
    }

    private void validateForPublish(Post post) {
        if (post.getTitle() == null || post.getTitle().isBlank()) {
            throw new BizException(ErrorCode.ARTICLE_TITLE_REQUIRED, "请填写文章标题");
        }
        if (post.getContentMd() == null || post.getContentMd().isBlank()) {
            throw new BizException(ErrorCode.ARTICLE_CONTENT_REQUIRED, "请填写文章正文");
        }
        if (post.getCategory() == null) {
            throw new BizException(ErrorCode.ARTICLE_CATEGORY_REQUIRED, "请选择文章分类");
        }
        if (post.getSubCategory() != null && !post.getCategory().getId().equals(post.getSubCategory().getParentId())) {
            throw new BizException(ErrorCode.ARTICLE_SUBCATEGORY_INVALID, "子分类不属于所选专题");
        }
    }

    private void ensureSlugAndMetrics(Post post) {
        if (post.getSlug() == null || post.getSlug().isBlank()) {
            String title = post.getTitle();
            if (title != null && !title.isBlank()) {
                final Long id = post.getId();
                post.setSlug(SlugUtils.generateAutoSlug(title,
                        candidate -> id == null ? postRepository.existsBySlug(candidate) : postRepository.existsBySlugAndIdNot(candidate, id)));
            }
        }
        int words = MarkdownUtils.countWords(post.getContentMd());
        post.setWordCount(words);
        post.setReadingTimeMinutes(MarkdownUtils.readingTimeMinutes(words));
    }

    @SuppressWarnings("unchecked")
    private void applyRequest(Post post, PostSaveRequest req) {
        if (req.isTitlePresent() && req.getTitle() != null) {
            String title = req.getTitle().trim();
            if (title.length() > 200) {
                throw validationError("title", "标题长度不能超过200");
            }
            post.setTitle(title);
        }
        if (req.isSummaryPresent()) {
            if (req.getSummary() == null) {
                post.setSummary(null);
            } else {
                String summary = req.getSummary().trim();
                if (summary.length() > 300) {
                    throw validationError("summary", "摘要长度不能超过300");
                }
                post.setSummary(summary.isEmpty() ? null : summary);
            }
        }
        if (req.isContentMdPresent() && req.getContentMd() != null) {
            post.setContentMd(req.getContentMd());
        }
        if (req.isCategoryIdPresent()) {
            if (req.getCategoryId() == null) {
                if (post.getStatus() != PostStatus.DRAFT) {
                    throw validationError("categoryId", "已提交或已发布的文章不能清空分类");
                }
                post.setCategory(null);
                post.setSubCategory(null);
            } else {
                Category category = categoryRepository.findById(req.getCategoryId())
                        .filter(c -> c.getParentId() == null)
                        .orElseThrow(() -> new BizException(ErrorCode.CATEGORY_NOT_FOUND, "分类不存在"));
                boolean changed = post.getCategory() == null || !post.getCategory().getId().equals(category.getId());
                post.setCategory(category);
                if (changed && post.getSubCategory() != null
                        && !category.getId().equals(post.getSubCategory().getParentId())) {
                    post.setSubCategory(null);
                }
            }
        }
        if (req.isSubCategoryIdPresent()) {
            if (req.getSubCategoryId() == null) {
                post.setSubCategory(null);
            } else {
                if (post.getCategory() == null) {
                    throw new BizException(ErrorCode.ARTICLE_SUBCATEGORY_INVALID, "子分类不属于所选专题");
                }
                Category sub = categoryRepository.findById(req.getSubCategoryId())
                        .orElseThrow(() -> new BizException(ErrorCode.CATEGORY_NOT_FOUND, "分类不存在"));
                if (sub.getParentId() == null || !sub.getParentId().equals(post.getCategory().getId())) {
                    throw new BizException(ErrorCode.ARTICLE_SUBCATEGORY_INVALID, "子分类不属于所选专题");
                }
                post.setSubCategory(sub);
            }
        }
        if (req.isTagsPresent()) {
            List<String> raw = req.getTags() == null ? List.of() : req.getTags();
            LinkedHashMap<String, String> unique = new LinkedHashMap<>();
            for (String t : raw) {
                if (t == null) {
                    continue;
                }
                String name = t.trim();
                if (name.isEmpty()) {
                    continue;
                }
                if (name.length() > 40) {
                    throw validationError("tags", "单个标签长度不能超过40");
                }
                unique.putIfAbsent(name.toLowerCase(Locale.ROOT), name);
            }
            if (unique.size() > MAX_TAGS) {
                throw validationError("tags", "标签最多 " + MAX_TAGS + " 个");
            }
            LinkedHashSet<Tag> tagSet = new LinkedHashSet<>();
            for (String name : unique.values()) {
                Tag tag = tagRepository.findByNameIgnoreCase(name).orElseGet(() -> tagRepository.save(new Tag(name)));
                tagSet.add(tag);
            }
            post.getTags().clear();
            post.getTags().addAll(tagSet);
        }
        if (req.isVisibilityPresent() && req.getVisibility() != null) {
            try {
                post.setVisibility(PostVisibility.valueOf(req.getVisibility().trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException e) {
                throw validationError("visibility", "可见性必须为 PUBLIC 或 PRIVATE");
            }
        }
        if (req.isCoverImageUrlPresent()) {
            if (req.getCoverImageUrl() == null) {
                post.setCoverImageUrl(null);
            } else {
                String url = req.getCoverImageUrl().trim();
                if (url.length() > 500) {
                    throw validationError("coverImageUrl", "封面地址长度不能超过500");
                }
                post.setCoverImageUrl(url.isEmpty() ? null : url);
            }
        }
        if (req.isCoverVariantPresent() && req.getCoverVariant() != null) {
            try {
                post.setCoverVariant(CoverVariant.valueOf(req.getCoverVariant().trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException e) {
                throw validationError("coverVariant", "封面样式必须为 ORANGE、CYAN、DUSK 或 NONE");
            }
        }
        if (req.isSeoDescriptionPresent()) {
            if (req.getSeoDescription() == null) {
                post.setSeoDescription(null);
            } else {
                String seo = req.getSeoDescription().trim();
                if (seo.length() > 300) {
                    throw validationError("seoDescription", "SEO 摘要长度不能超过300");
                }
                post.setSeoDescription(seo.isEmpty() ? null : seo);
            }
        }
        if (req.isSlugPresent() && req.getSlug() != null) {
            String slug = req.getSlug().trim();
            if (slug.isEmpty()) {
                // 显式空串：自动重新生成
                post.setSlug(null);
            } else {
                if (!SlugUtils.isValid(slug)) {
                    throw validationError("slug", "Slug 格式不正确（仅小写字母、数字与连字符，3-120 位）");
                }
                final Long id = post.getId();
                boolean conflict = id == null ? postRepository.existsBySlug(slug) : postRepository.existsBySlugAndIdNot(slug, id);
                if (conflict) {
                    throw new BizException(ErrorCode.ARTICLE_SLUG_CONFLICT, "URL Slug 已被占用");
                }
                post.setSlug(slug);
            }
        }
        if (req.isPublishAtPresent()) {
            if (req.getPublishAt() == null) {
                post.setPublishAt(null);
            } else {
                LocalDateTime at = TimeUtils.toLocal(req.getPublishAt());
                if (!at.isAfter(TimeUtils.nowLocal())) {
                    throw new BizException(ErrorCode.ARTICLE_SCHEDULE_TIME_INVALID, "定时发布时间必须晚于当前时间");
                }
                post.setPublishAt(at);
            }
        }
    }

    private static BizException validationError(String field, String message) {
        List<Map<String, String>> errors = new ArrayList<>();
        errors.add(Map.of("field", field, "message", message));
        return new BizException(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", Map.of("fieldErrors", errors));
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
