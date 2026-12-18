package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.PostDailyStat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface PostDailyStatRepository extends JpaRepository<PostDailyStat, Long> {

    @Modifying
    @Query(value = """
            INSERT INTO post_daily_stats (post_id, stat_date, view_count)
            VALUES (:postId, :statDate, 1)
            ON DUPLICATE KEY UPDATE view_count = view_count + 1
            """, nativeQuery = true)
    void upsertIncrement(@Param("postId") Long postId, @Param("statDate") LocalDate statDate);

    @Query(value = """
            SELECT s.stat_date, SUM(s.view_count)
            FROM post_daily_stats s
            WHERE s.stat_date BETWEEN :from AND :to
            GROUP BY s.stat_date
            """, nativeQuery = true)
    List<Object[]> sumDailyViews(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query(value = """
            SELECT s.stat_date, SUM(s.view_count)
            FROM post_daily_stats s
            JOIN posts p ON p.id = s.post_id
            WHERE s.stat_date BETWEEN :from AND :to AND p.author_id = :authorId
            GROUP BY s.stat_date
            """, nativeQuery = true)
    List<Object[]> sumDailyViewsByAuthor(@Param("from") LocalDate from,
                                         @Param("to") LocalDate to,
                                         @Param("authorId") Long authorId);
}
