package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.Tag;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.Locale;

public final class PostSpecifications {

    private PostSpecifications() {
    }

    public static String escapeLike(String s) {
        return s.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }

    public static Specification<Post> all() {
        return (root, query, cb) -> cb.conjunction();
    }

    public static Specification<Post> publicVisible(LocalDateTime now) {
        return (root, query, cb) -> cb.and(
                cb.equal(root.get("status"), PostStatus.PUBLISHED),
                cb.equal(root.get("visibility"), PostVisibility.PUBLIC),
                cb.isNotNull(root.get("publishedAt")),
                cb.lessThanOrEqualTo(root.get("publishedAt"), now));
    }

    public static Specification<Post> categoryIdEquals(Long categoryId) {
        return (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }

    public static Specification<Post> subCategoryIdEquals(Long subCategoryId) {
        return (root, query, cb) -> cb.equal(root.get("subCategory").get("id"), subCategoryId);
    }

    public static Specification<Post> authorIdEquals(Long authorId) {
        return (root, query, cb) -> cb.equal(root.get("author").get("id"), authorId);
    }

    public static Specification<Post> tagIdEquals(Long tagId) {
        return (root, query, cb) -> {
            Subquery<Long> sq = query.subquery(Long.class);
            Root<Post> p2 = sq.from(Post.class);
            Join<Post, Tag> t = p2.join("tags");
            sq.select(p2.get("id")).where(cb.equal(p2.get("id"), root.get("id")), cb.equal(t.get("id"), tagId));
            return cb.exists(sq);
        };
    }

    public static Specification<Post> keyword(String kw) {
        String pattern = "%" + escapeLike(kw.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> {
            Subquery<Long> sq = query.subquery(Long.class);
            Root<Post> p2 = sq.from(Post.class);
            Join<Post, Tag> t = p2.join("tags");
            sq.select(p2.get("id")).where(cb.equal(p2.get("id"), root.get("id")),
                    cb.like(cb.lower(t.get("name")), pattern, '!'));
            return cb.or(
                    cb.like(cb.lower(root.get("title")), pattern, '!'),
                    cb.like(cb.lower(root.get("summary")), pattern, '!'),
                    cb.exists(sq));
        };
    }

    public static Specification<Post> displayStatusFilter(String status) {
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            return null;
        }
        return switch (status.toUpperCase(Locale.ROOT)) {
            case "DRAFT" -> (root, query, cb) -> cb.equal(root.get("status"), PostStatus.DRAFT);
            case "REVIEWING" -> (root, query, cb) -> cb.equal(root.get("status"), PostStatus.REVIEWING);
            case "PUBLISHED" -> (root, query, cb) -> cb.and(
                    cb.equal(root.get("status"), PostStatus.PUBLISHED),
                    cb.isNotNull(root.get("publishedAt")));
            case "SCHEDULED" -> (root, query, cb) -> cb.and(
                    cb.equal(root.get("status"), PostStatus.PUBLISHED),
                    cb.isNull(root.get("publishedAt")),
                    cb.isNotNull(root.get("publishAt")));
            default -> throw new IllegalArgumentException("status");
        };
    }
}
