package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findByParentIdIsNullOrderBySortOrderAscIdAsc();

    List<Category> findByParentIdOrderBySortOrderAscIdAsc(Long parentId);

    Optional<Category> findBySlug(String slug);

    long countByParentIdIsNull();
}
