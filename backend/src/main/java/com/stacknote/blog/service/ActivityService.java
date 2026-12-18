package com.stacknote.blog.service;

import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.PostActivity;
import com.stacknote.blog.repository.PostActivityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ActivityService {

    public static final String UNTITLED = "未命名草稿";

    private final PostActivityRepository activityRepository;

    public static String displayTitle(Post post) {
        return post.getTitle() == null || post.getTitle().isBlank() ? UNTITLED : post.getTitle().trim();
    }

    public PostActivity record(Long userId, Post post, String type, String badge, String badgeTone, String message) {
        return record(userId, post, type, badge, badgeTone, message, TimeUtils.nowLocal());
    }

    public PostActivity record(Long userId, Post post, String type, String badge, String badgeTone, String message, LocalDateTime occurredAt) {
        PostActivity activity = new PostActivity();
        activity.setUserId(userId);
        activity.setPostId(post == null ? null : post.getId());
        activity.setPostTitle(post == null ? null : displayTitle(post));
        activity.setType(type);
        activity.setMessage(message);
        activity.setBadge(badge);
        activity.setBadgeTone(badgeTone);
        activity.setOccurredAt(occurredAt);
        return activityRepository.save(activity);
    }

    /**
     * 自动保存动态：同一文章 10 分钟内只保留最新一条（刷新时间与内容）
     */
    public void recordAutosave(Long userId, Post post) {
        String title = displayTitle(post);
        String message = "「" + title + "」自动保存";
        LocalDateTime now = TimeUtils.nowLocal();
        PostActivity existing = activityRepository
                .findFirstByPostIdAndTypeOrderByOccurredAtDesc(post.getId(), "AUTOSAVE")
                .orElse(null);
        if (existing != null && existing.getOccurredAt() != null
                && existing.getOccurredAt().isAfter(now.minusMinutes(10))) {
            existing.setUserId(userId);
            existing.setPostTitle(title);
            existing.setMessage(message);
            existing.setBadge("已保存");
            existing.setBadgeTone("neutral");
            existing.setOccurredAt(now);
            activityRepository.save(existing);
            return;
        }
        record(userId, post, "AUTOSAVE", "已保存", "neutral", message, now);
    }
}
