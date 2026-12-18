package com.stacknote.blog.service;

import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Category;
import com.stacknote.blog.domain.enums.PostStatus;
import com.stacknote.blog.domain.enums.PostVisibility;
import com.stacknote.blog.dto.response.SubCategoryDto;
import com.stacknote.blog.dto.response.TopicDto;
import com.stacknote.blog.repository.CategoryRepository;
import com.stacknote.blog.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class TopicService {

    private final CategoryRepository categoryRepository;
    private final PostRepository postRepository;

    @Transactional(readOnly = true)
    public List<TopicDto> listTopics() {
        LocalDateTime now = TimeUtils.nowLocal();
        Map<Long, Long> topicCounts = toCountMap(postRepository.countPublicByCategory(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));
        Map<Long, Long> subCounts = toCountMap(postRepository.countPublicBySubCategory(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));
        Map<Long, LocalDateTime> updatedAt = toTimeMap(postRepository.maxPublicPublishedAtByCategory(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));
        return categoryRepository.findByParentIdIsNullOrderBySortOrderAscIdAsc().stream()
                .map(topic -> buildTopic(topic, topicCounts.getOrDefault(topic.getId(), 0L), updatedAt.get(topic.getId()), subCounts))
                .toList();
    }

    @Transactional(readOnly = true)
    public TopicDto getTopic(String slug) {
        Category topic = categoryRepository.findBySlug(slug)
                .filter(c -> c.getParentId() == null)
                .orElseThrow(() -> new BizException(ErrorCode.TOPIC_NOT_FOUND, "专题不存在"));
        LocalDateTime now = TimeUtils.nowLocal();
        Map<Long, Long> topicCounts = toCountMap(postRepository.countPublicByCategory(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));
        Map<Long, Long> subCounts = toCountMap(postRepository.countPublicBySubCategory(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));
        Map<Long, LocalDateTime> updatedAt = toTimeMap(postRepository.maxPublicPublishedAtByCategory(PostStatus.PUBLISHED, PostVisibility.PUBLIC, now));
        return buildTopic(topic, topicCounts.getOrDefault(topic.getId(), 0L), updatedAt.get(topic.getId()), subCounts);
    }

    private TopicDto buildTopic(Category topic, long postCount, LocalDateTime maxPublishedAt, Map<Long, Long> subCounts) {
        List<SubCategoryDto> subs = categoryRepository.findByParentIdOrderBySortOrderAscIdAsc(topic.getId()).stream()
                .map(sub -> new SubCategoryDto(sub.getId(), sub.getName(), sub.getSlug(), subCounts.getOrDefault(sub.getId(), 0L)))
                .toList();
        return new TopicDto(
                topic.getId(),
                topic.getName(),
                topic.getSlug(),
                topic.getDescription(),
                topic.getAccentColor(),
                postCount,
                TimeUtils.toOffset(maxPublishedAt),
                subs);
    }

    private static Map<Long, Long> toCountMap(List<Object[]> rows) {
        Map<Long, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            if (row[0] != null) {
                map.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }
        return map;
    }

    private static Map<Long, LocalDateTime> toTimeMap(List<Object[]> rows) {
        Map<Long, LocalDateTime> map = new HashMap<>();
        for (Object[] row : rows) {
            if (row[0] != null && row[1] != null) {
                Object v = row[1];
                LocalDateTime ldt;
                if (v instanceof LocalDateTime l) {
                    ldt = l;
                } else if (v instanceof java.sql.Timestamp ts) {
                    ldt = ts.toLocalDateTime();
                } else {
                    ldt = LocalDateTime.parse(v.toString());
                }
                map.put(((Number) row[0]).longValue(), ldt);
            }
        }
        return map;
    }
}
