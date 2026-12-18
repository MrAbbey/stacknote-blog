package com.stacknote.blog.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.stacknote.blog.common.api.PageResult;
import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.MarkdownUtils;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Category;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.Tag;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;
import com.stacknote.blog.dto.response.*;
import com.stacknote.blog.repository.CategoryRepository;
import com.stacknote.blog.repository.PostDailyStatRepository;
import com.stacknote.blog.repository.PostRepository;
import com.stacknote.blog.repository.PostSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PublicPostService {

    private final PostRepository postRepository;
    private final PostDailyStatRepository dailyStatRepository;
    private final CategoryRepository categoryRepository;

    /** 同一访客对同一文章 1 小时内只计一次阅读 */
    private final Cache<String, Boolean> viewDedupe = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofHours(1))
            .maximumSize(200_000)
            .build();

    @Transactional(readOnly = true)
    public PageResult<PostCardDto> list(int page, int size, String topicSlug, String subCategorySlug, Long tagId, String sort) {
        int p = Math.max(1, page);
        int s = Math.min(Math.max(1, size), 50);
        LocalDateTimeHolder holder = nowHolder();
        Specification<Post> spec = PostSpecifications.publicVisible(holder.now);

        if (topicSlug != null && !topicSlug.isBlank()) {
            Category topic = categoryRepository.findBySlug(topicSlug.trim())
                    .filter(c -> c.getParentId() == null)
                    .orElseThrow(() -> new BizException(ErrorCode.TOPIC_NOT_FOUND, "专题不存在"));
            spec = spec.and(PostSpecifications.categoryIdEquals(topic.getId()));
        }
        if (subCategorySlug != null && !subCategorySlug.isBlank()) {
            Category sub = categoryRepository.findBySlug(subCategorySlug.trim())
                    .filter(c -> c.getParentId() != null)
                    .orElseThrow(() -> new BizException(ErrorCode.CATEGORY_NOT_FOUND, "分类不存在"));
            spec = spec.and(PostSpecifications.subCategoryIdEquals(sub.getId()));
        }
        if (tagId != null) {
            spec = spec.and(PostSpecifications.tagIdEquals(tagId));
        }

        boolean asc = sort != null && sort.trim().equalsIgnoreCase("published_at,asc");
        Sort sortObj = asc
                ? Sort.by(Sort.Order.asc("publishedAt"), Sort.Order.asc("id"))
                : Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.desc("id"));
        Page<Post> result = postRepository.findAll(spec, PageRequest.of(p - 1, s, sortObj));
        List<PostCardDto> items = result.getContent().stream().map(DtoMapper::postCard).toList();
        return PageResult.of(items, result);
    }

    /**
     * 文章详情：成功访问时计一次阅读（登录作者本人不计、同访客 1 小时去重）
     */
    @Transactional
    public PostDetailDto getDetail(String slug, Long viewerUserId, String clientIp, String userAgent) {
        LocalDateTime now = TimeUtils.nowLocal();
        Post post = postRepository.findPublicBySlug(slug, PostStatus.PUBLISHED, PostVisibility.PUBLIC, now)
                .orElseThrow(() -> new BizException(ErrorCode.ARTICLE_NOT_FOUND, "文章不存在"));

        if (viewerUserId == null) {
            String fingerprint = sha256(clientIp + "|" + (userAgent == null ? "" : userAgent));
            String key = post.getId() + ":" + fingerprint;
            if (viewDedupe.getIfPresent(key) == null) {
                viewDedupe.put(key, Boolean.TRUE);
                post.setViewCount(post.getViewCount() + 1);
                postRepository.save(post);
                dailyStatRepository.upsertIncrement(post.getId(), TimeUtils.today());
            }
        }

        List<TocItemDto> toc = MarkdownUtils.extractToc(post.getContentMd());

        Post prev = postRepository.findPrevPublic(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now,
                        post.getPublishedAt(), post.getId(), PageRequest.of(0, 1))
                .stream().findFirst().orElse(null);
        Post next = postRepository.findNextPublic(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now,
                        post.getPublishedAt(), post.getId(), PageRequest.of(0, 1))
                .stream().findFirst().orElse(null);

        List<PostCardDto> related = buildRelated(post, now);

        List<TagRef> tags = post.getTags().stream()
                .sorted(Comparator.comparing(Tag::getId))
                .map(t -> new TagRef(t.getId(), t.getName()))
                .toList();

        AuthorCardDto authorCard = DtoMapper.authorCard(post.getAuthor(),
                postRepository.countPublicVisibleByAuthor(post.getAuthor().getId(),
                        PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));

        return new PostDetailDto(
                post.getId(),
                post.getTitle(),
                post.getSlug(),
                post.getSummary(),
                post.getContentMd(),
                toc,
                post.getCoverImageUrl(),
                post.getCoverVariant() == null ? null : post.getCoverVariant().name(),
                DtoMapper.categoryRef(post.getCategory()),
                DtoMapper.categoryRef(post.getSubCategory()),
                tags,
                authorCard,
                TimeUtils.toOffset(post.getPublishedAt()),
                TimeUtils.toOffset(post.getUpdatedAt()),
                post.getReadingTimeMinutes(),
                post.getWordCount(),
                post.getViewCount(),
                new PostSeoDto(null, post.getSeoDescription()),
                prev == null ? null : new PostRefDto(prev.getId(), prev.getTitle(), prev.getSlug()),
                next == null ? null : new PostRefDto(next.getId(), next.getTitle(), next.getSlug()),
                related
        );
    }

    private List<PostCardDto> buildRelated(Post post, LocalDateTime now) {
        List<Post> chosen = new ArrayList<>();
        if (post.getCategory() != null) {
            Set<Long> ownTagIds = post.getTags().stream().map(Tag::getId).collect(Collectors.toSet());
            List<Post> candidates = postRepository.findRelatedInCategory(
                    post.getCategory().getId(), post.getId(), PostStatus.PUBLISHED, PostVisibility.PUBLIC, now,
                    PageRequest.of(0, 20));
            candidates.sort(Comparator
                    .comparingInt((Post p) -> (int) p.getTags().stream().filter(t -> ownTagIds.contains(t.getId())).count())
                    .reversed()
                    .thenComparing(Post::getPublishedAt, Comparator.reverseOrder())
                    .thenComparing(Post::getId, Comparator.reverseOrder()));
            for (Post c : candidates) {
                if (chosen.size() >= 3) {
                    break;
                }
                chosen.add(c);
            }
        }
        if (chosen.size() < 3) {
            Set<Long> ids = chosen.stream().map(Post::getId).collect(Collectors.toSet());
            ids.add(post.getId());
            List<Post> latest = postRepository.findLatestPublic(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now, PageRequest.of(0, 12));
            for (Post c : latest) {
                if (chosen.size() >= 3) {
                    break;
                }
                if (!ids.contains(c.getId())) {
                    chosen.add(c);
                    ids.add(c.getId());
                }
            }
        }
        return chosen.stream().map(DtoMapper::postCard).toList();
    }

    private static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(64);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(input.hashCode());
        }
    }

    private static LocalDateTimeHolder nowHolder() {
        return new LocalDateTimeHolder(TimeUtils.nowLocal());
    }

    private record LocalDateTimeHolder(java.time.LocalDateTime now) {
    }
}
