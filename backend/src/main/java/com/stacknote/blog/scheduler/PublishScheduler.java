package com.stacknote.blog.scheduler;

import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.repository.PostRepository;
import com.stacknote.blog.service.ActivityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 定时发布任务：每 30 秒扫描到点的定时文章，写入 published_at 使其上线。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PublishScheduler {

    private final PostRepository postRepository;
    private final ActivityService activityService;

    @Scheduled(fixedDelay = 30_000, initialDelay = 10_000)
    @Transactional
    public void publishDuePosts() {
        LocalDateTime now = TimeUtils.nowLocal();
        List<Post> due = postRepository.findDueScheduled(PostStatus.PUBLISHED, now);
        if (due.isEmpty()) {
            return;
        }
        for (Post post : due) {
            post.setPublishedAt(post.getPublishAt());
            postRepository.save(post);
            Long userId = post.getAuthor() == null ? null : post.getAuthor().getId();
            activityService.record(userId, post, "PUBLISHED", "已发布", "success",
                    "「" + ActivityService.displayTitle(post) + "」定时发布成功");
        }
        log.info("定时发布上线 {} 篇文章: {}", due.size(), due.stream().map(Post::getId).toList());
    }
}
