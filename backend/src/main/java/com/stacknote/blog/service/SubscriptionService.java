package com.stacknote.blog.service;

import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Category;
import com.stacknote.blog.domain.entity.Subscription;
import com.stacknote.blog.domain.enums.SubscriptionType;
import com.stacknote.blog.dto.request.SubscribeRequest;
import com.stacknote.blog.dto.response.SubscriptionResponse;
import com.stacknote.blog.repository.CategoryRepository;
import com.stacknote.blog.repository.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final SubscriptionRepository subscriptionRepository;
    private final CategoryRepository categoryRepository;

    @Transactional
    public SubscriptionResponse subscribe(SubscribeRequest request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (email.isEmpty() || email.length() > 120 || !EMAIL_PATTERN.matcher(email).matches()) {
            throw new BizException(ErrorCode.SUBSCRIPTION_INVALID_EMAIL, "邮箱格式不正确");
        }
        SubscriptionType type = parseType(request.getType());
        Category topic = null;
        if (type == SubscriptionType.TOPIC) {
            topic = resolveTopic(request);
        }

        Optional<Subscription> existing = type == SubscriptionType.TOPIC
                ? subscriptionRepository.findByEmailAndTypeAndCategoryId(email, type, topic.getId())
                : subscriptionRepository.findByEmailAndTypeAndCategoryIdIsNull(email, type);
        if (existing.isPresent()) {
            return toResponse(existing.get(), topic, true);
        }

        Subscription sub = new Subscription();
        sub.setEmail(email);
        sub.setType(type);
        sub.setCategoryId(topic == null ? null : topic.getId());
        try {
            sub = subscriptionRepository.saveAndFlush(sub);
        } catch (DataIntegrityViolationException e) {
            // 并发重复订阅：返回已有记录
            Subscription again = type == SubscriptionType.TOPIC
                    ? subscriptionRepository.findByEmailAndTypeAndCategoryId(email, type, topic.getId()).orElseThrow(() -> e)
                    : subscriptionRepository.findByEmailAndTypeAndCategoryIdIsNull(email, type).orElseThrow(() -> e);
            return toResponse(again, topic, true);
        }
        return toResponse(sub, topic, false);
    }

    private SubscriptionType parseType(String raw) {
        if (raw == null || raw.isBlank()) {
            throw validationError("type", "订阅类型不能为空");
        }
        try {
            return SubscriptionType.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw validationError("type", "订阅类型必须为 UPDATE、TOPIC 或 WEEKLY");
        }
    }

    private Category resolveTopic(SubscribeRequest request) {
        Category category = null;
        if (request.getTopicSlug() != null && !request.getTopicSlug().isBlank()) {
            category = categoryRepository.findBySlug(request.getTopicSlug().trim()).orElse(null);
        } else if (request.getTopicId() != null) {
            category = categoryRepository.findById(request.getTopicId()).orElse(null);
        }
        if (category == null) {
            throw new BizException(ErrorCode.TOPIC_NOT_FOUND, "专题不存在");
        }
        if (category.getParentId() != null) {
            throw new BizException(ErrorCode.SUBSCRIPTION_TOPIC_INVALID, "请选择一级专题进行订阅");
        }
        return category;
    }

    private static BizException validationError(String field, String message) {
        List<Map<String, String>> errors = new ArrayList<>();
        errors.add(Map.of("field", field, "message", message));
        return new BizException(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", Map.of("fieldErrors", errors));
    }

    private static SubscriptionResponse toResponse(Subscription sub, Category topic, boolean already) {
        return new SubscriptionResponse(
                sub.getId(),
                sub.getEmail(),
                sub.getType().name(),
                topic == null ? null : DtoMapper.categoryRef(topic),
                already,
                TimeUtils.toOffset(sub.getCreatedAt()));
    }
}
