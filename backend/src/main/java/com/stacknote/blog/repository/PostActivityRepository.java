package com.stacknote.blog.repository;

import com.stacknote.blog.domain.entity.PostActivity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PostActivityRepository extends JpaRepository<PostActivity, Long> {

    List<PostActivity> findAllByOrderByOccurredAtDescIdDesc(Pageable pageable);

    List<PostActivity> findByUserIdOrderByOccurredAtDescIdDesc(Long userId, Pageable pageable);

    Optional<PostActivity> findFirstByPostIdAndTypeOrderByOccurredAtDesc(Long postId, String type);
}
