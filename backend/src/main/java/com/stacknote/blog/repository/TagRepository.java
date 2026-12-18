package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.Tag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TagRepository extends JpaRepository<Tag, Long> {

    Optional<Tag> findByNameIgnoreCase(String name);

    @Query(value = """
            SELECT t.id, t.name, COUNT(*) AS cnt
            FROM tags t
            JOIN post_tags pt ON pt.tag_id = t.id
            JOIN posts p ON p.id = pt.post_id
            WHERE p.status = 'PUBLISHED' AND p.visibility = 'PUBLIC'
              AND p.published_at IS NOT NULL AND p.published_at <= :now
            GROUP BY t.id, t.name
            ORDER BY cnt DESC, t.id ASC
            LIMIT :limit
            """, nativeQuery = true)
    List<Object[]> findHotTags(@Param("now") LocalDateTime now, @Param("limit") int limit);
}
