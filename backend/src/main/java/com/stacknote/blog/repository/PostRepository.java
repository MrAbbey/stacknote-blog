package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PostRepository extends JpaRepository<Post, Long>, JpaSpecificationExecutor<Post> {

    Optional<Post> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    @Query("""
            select p from Post p
            where p.slug = :slug and p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
            """)
    Optional<Post> findPublicBySlug(@Param("slug") String slug,
                                    @Param("status") PostStatus status,
                                    @Param("visibility") PostVisibility visibility,
                                    @Param("now") LocalDateTime now);

    @Query("""
            select p from Post p
            where p.featured = true and p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
            order by p.publishedAt desc, p.id desc
            """)
    List<Post> findFeaturedPublic(@Param("status") PostStatus status,
                                  @Param("visibility") PostVisibility visibility,
                                  @Param("now") LocalDateTime now,
                                  Pageable pageable);

    @Query("""
            select count(p) from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
            """)
    long countPublicVisible(@Param("status") PostStatus status,
                            @Param("visibility") PostVisibility visibility,
                            @Param("now") LocalDateTime now);

    @Query("""
            select count(p) from Post p
            where p.author.id = :authorId and p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
            """)
    long countPublicVisibleByAuthor(@Param("authorId") Long authorId,
                                    @Param("status") PostStatus status,
                                    @Param("visibility") PostVisibility visibility,
                                    @Param("now") LocalDateTime now);

    @Query("""
            select p from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
              and (p.publishedAt < :pub or (p.publishedAt = :pub and p.id < :id))
            order by p.publishedAt desc, p.id desc
            """)
    List<Post> findPrevPublic(@Param("status") PostStatus status,
                              @Param("visibility") PostVisibility visibility,
                              @Param("now") LocalDateTime now,
                              @Param("pub") LocalDateTime publishedAt,
                              @Param("id") Long id,
                              Pageable pageable);

    @Query("""
            select p from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
              and (p.publishedAt > :pub or (p.publishedAt = :pub and p.id > :id))
            order by p.publishedAt asc, p.id asc
            """)
    List<Post> findNextPublic(@Param("status") PostStatus status,
                              @Param("visibility") PostVisibility visibility,
                              @Param("now") LocalDateTime now,
                              @Param("pub") LocalDateTime publishedAt,
                              @Param("id") Long id,
                              Pageable pageable);

    @Query("""
            select p from Post p
            where p.category.id = :categoryId and p.id <> :excludeId
              and p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
            order by p.publishedAt desc, p.id desc
            """)
    List<Post> findRelatedInCategory(@Param("categoryId") Long categoryId,
                                     @Param("excludeId") Long excludeId,
                                     @Param("status") PostStatus status,
                                     @Param("visibility") PostVisibility visibility,
                                     @Param("now") LocalDateTime now,
                                     Pageable pageable);

    @Query("""
            select p from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
            order by p.publishedAt desc, p.id desc
            """)
    List<Post> findLatestPublic(@Param("status") PostStatus status,
                                @Param("visibility") PostVisibility visibility,
                                @Param("now") LocalDateTime now,
                                Pageable pageable);

    @Query("""
            select p.category.id, count(p) from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
              and p.category is not null
            group by p.category.id
            """)
    List<Object[]> countPublicByCategory(@Param("status") PostStatus status,
                                         @Param("visibility") PostVisibility visibility,
                                         @Param("now") LocalDateTime now);

    @Query("""
            select p.subCategory.id, count(p) from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
              and p.subCategory is not null
            group by p.subCategory.id
            """)
    List<Object[]> countPublicBySubCategory(@Param("status") PostStatus status,
                                            @Param("visibility") PostVisibility visibility,
                                            @Param("now") LocalDateTime now);

    @Query("""
            select p.category.id, max(p.publishedAt) from Post p
            where p.status = :status and p.visibility = :visibility
              and p.publishedAt is not null and p.publishedAt <= :now
              and p.category is not null
            group by p.category.id
            """)
    List<Object[]> maxPublicPublishedAtByCategory(@Param("status") PostStatus status,
                                                  @Param("visibility") PostVisibility visibility,
                                                  @Param("now") LocalDateTime now);

    @Query("""
            select p from Post p
            where p.status = :status and p.publishedAt is null
              and p.publishAt is not null and p.publishAt <= :now
            """)
    List<Post> findDueScheduled(@Param("status") PostStatus status, @Param("now") LocalDateTime now);

    @Query("select coalesce(sum(p.viewCount), 0) from Post p where (:authorId is null or p.author.id = :authorId)")
    long sumViewCount(@Param("authorId") Long authorId);

    @Query("""
            select avg(p.readingTimeMinutes) from Post p
            where p.status = :status and (:authorId is null or p.author.id = :authorId)
            """)
    Double avgReadingTimePublished(@Param("status") PostStatus status, @Param("authorId") Long authorId);

    @Query("""
            select avg(p.readingTimeMinutes) from Post p
            where p.status = :status and p.publishedAt >= :from and p.publishedAt < :to
              and (:authorId is null or p.author.id = :authorId)
            """)
    Double avgReadingTimePublishedBetween(@Param("status") PostStatus status,
                                          @Param("from") LocalDateTime from,
                                          @Param("to") LocalDateTime to,
                                          @Param("authorId") Long authorId);

    @Query("""
            select count(p) from Post p
            where p.status = :status and p.publishedAt >= :from and p.publishedAt < :to
              and (:authorId is null or p.author.id = :authorId)
            """)
    long countPublishedBetween(@Param("status") PostStatus status,
                               @Param("from") LocalDateTime from,
                               @Param("to") LocalDateTime to,
                               @Param("authorId") Long authorId);

    @Query("""
            select p.category.id, count(p) from Post p
            where (:authorId is null or p.author.id = :authorId)
            group by p.category.id
            """)
    List<Object[]> countByCategoryForAuthor(@Param("authorId") Long authorId);

    // ---------- 搜索（公开可见文章） ----------

    String SEARCH_WHERE = """
            p.status = 'PUBLISHED' AND p.visibility = 'PUBLIC'
              AND p.published_at IS NOT NULL AND p.published_at <= :now
              AND (
                LOWER(p.title) LIKE :pattern ESCAPE '!'
                OR LOWER(COALESCE(p.summary, '')) LIKE :pattern ESCAPE '!'
                OR LOWER(p.content_md) LIKE :pattern ESCAPE '!'
                OR EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
                           WHERE pt.post_id = p.id AND LOWER(t.name) LIKE :pattern ESCAPE '!')
              )
            """;

    @Query(value = "SELECT p.* FROM posts p WHERE " + SEARCH_WHERE + """
            ORDER BY (
                CASE WHEN LOWER(p.title) LIKE :pattern ESCAPE '!' THEN 3 ELSE 0 END
                + CASE WHEN LOWER(COALESCE(p.summary, '')) LIKE :pattern ESCAPE '!' THEN 2 ELSE 0 END
                + CASE WHEN EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
                                    WHERE pt.post_id = p.id AND LOWER(t.name) LIKE :pattern ESCAPE '!') THEN 2 ELSE 0 END
                + CASE WHEN LOWER(p.content_md) LIKE :pattern ESCAPE '!' THEN 1 ELSE 0 END
            ) DESC, p.published_at DESC, p.id DESC
            """,
            countQuery = "SELECT COUNT(*) FROM posts p WHERE " + SEARCH_WHERE,
            nativeQuery = true)
    Page<Post> searchPublic(@Param("pattern") String pattern, @Param("now") LocalDateTime now, Pageable pageable);

    @Query(value = """
            SELECT t.name
            FROM tags t
            JOIN post_tags pt ON pt.tag_id = t.id
            JOIN posts p ON p.id = pt.post_id
            WHERE p.status = 'PUBLISHED' AND p.visibility = 'PUBLIC'
              AND p.published_at IS NOT NULL AND p.published_at <= :now
              AND LOWER(t.name) <> :kwLower
              AND (
                LOWER(p.title) LIKE :pattern ESCAPE '!'
                OR LOWER(COALESCE(p.summary, '')) LIKE :pattern ESCAPE '!'
                OR LOWER(p.content_md) LIKE :pattern ESCAPE '!'
                OR EXISTS (SELECT 1 FROM post_tags pt2 JOIN tags t2 ON t2.id = pt2.tag_id
                           WHERE pt2.post_id = p.id AND LOWER(t2.name) LIKE :pattern ESCAPE '!')
              )
            GROUP BY t.id, t.name
            ORDER BY t.id ASC
            LIMIT :limit
            """, nativeQuery = true)
    List<String> findRelatedTagNames(@Param("pattern") String pattern,
                                     @Param("kwLower") String kwLower,
                                     @Param("now") LocalDateTime now,
                                     @Param("limit") int limit);
}
