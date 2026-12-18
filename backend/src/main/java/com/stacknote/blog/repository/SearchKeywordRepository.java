package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.SearchKeyword;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SearchKeywordRepository extends JpaRepository<SearchKeyword, Long> {

    List<SearchKeyword> findAllByOrderBySearchCountDescKeywordAsc(Pageable pageable);

    @Modifying
    @Query(value = """
            INSERT INTO search_keywords (keyword, search_count, created_at, updated_at)
            VALUES (:keyword, 1, NOW(3), NOW(3))
            ON DUPLICATE KEY UPDATE search_count = search_count + 1, updated_at = NOW(3)
            """, nativeQuery = true)
    void increment(@Param("keyword") String keyword);
}
