package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.Subscription;
import com.stacknote.blog.domain.enums.SubscriptionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    Optional<Subscription> findByEmailAndTypeAndCategoryIdIsNull(String email, SubscriptionType type);

    Optional<Subscription> findByEmailAndTypeAndCategoryId(String email, SubscriptionType type, Long categoryId);

    long countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(LocalDateTime from, LocalDateTime to);

    @Query(value = """
            SELECT DATE(created_at) AS d, COUNT(*) AS c
            FROM subscriptions
            WHERE created_at >= :from
            GROUP BY DATE(created_at)
            ORDER BY d DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Object[]> recentDailyCounts(@Param("from") LocalDateTime from, @Param("limit") int limit);
}
