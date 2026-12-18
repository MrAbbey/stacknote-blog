package com.stacknote.blog.service;

import com.stacknote.blog.common.exception.BizException;
import com.stacknote.blog.common.exception.ErrorCode;
import com.stacknote.blog.common.util.DtoMapper;
import com.stacknote.blog.common.util.TimeUtils;
import com.stacknote.blog.domain.entity.Post;
import com.stacknote.blog.domain.entity.SearchKeyword;
import com.stacknote.blog.dto.response.HotSearchDto;
import com.stacknote.blog.dto.response.PostCardDto;
import com.stacknote.blog.dto.response.SearchResponse;
import com.stacknote.blog.repository.PostRepository;
import com.stacknote.blog.repository.PostSpecifications;
import com.stacknote.blog.repository.SearchKeywordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class SearchService {

    private final PostRepository postRepository;
    private final SearchKeywordRepository searchKeywordRepository;

    @Transactional
    public SearchResponse search(String q, int page, int size) {
        String keyword = q == null ? "" : q.trim().replaceAll("\\s+", " ");
        if (keyword.isEmpty()) {
            throw new BizException(ErrorCode.SEARCH_KEYWORD_REQUIRED, "请输入搜索关键词");
        }
        if (keyword.length() > 50) {
            List<java.util.Map<String, String>> errors = new ArrayList<>();
            errors.add(java.util.Map.of("field", "q", "message", "关键词长度不能超过50"));
            throw new BizException(ErrorCode.COMMON_VALIDATION_FAILED, "参数校验失败", java.util.Map.of("fieldErrors", errors));
        }
        int p = Math.max(1, page);
        int s = Math.min(Math.max(1, size), 50);
        LocalDateTime now = TimeUtils.nowLocal();
        String lower = keyword.toLowerCase(Locale.ROOT);
        String pattern = "%" + PostSpecifications.escapeLike(lower) + "%";

        long start = System.nanoTime();
        Page<Post> result = postRepository.searchPublic(pattern, now, PageRequest.of(p - 1, s));
        long tookMs = Math.max(0, (System.nanoTime() - start) / 1_000_000);

        try {
            searchKeywordRepository.increment(lower);
        } catch (Exception ignored) {
            // 搜索词计数失败不影响搜索
        }

        List<PostCardDto> items = result.getContent().stream().map(DtoMapper::postCard).toList();
        List<HotSearchDto> hot = loadHot(5);

        List<String> related = new ArrayList<>();
        if (result.getTotalElements() > 0) {
            related = postRepository.findRelatedTagNames(pattern, lower, now, 5);
        }
        if (related.isEmpty()) {
            related = hot.stream()
                    .map(HotSearchDto::keyword)
                    .filter(k -> !k.equalsIgnoreCase(keyword))
                    .limit(5)
                    .toList();
        }

        return new SearchResponse(
                keyword,
                tookMs,
                items,
                p,
                s,
                result.getTotalElements(),
                result.getTotalPages(),
                result.hasNext(),
                hot,
                related
        );
    }

    @Transactional(readOnly = true)
    public List<HotSearchDto> hot(int limit) {
        int l = Math.min(Math.max(1, limit), 20);
        return loadHot(l);
    }

    private List<HotSearchDto> loadHot(int limit) {
        List<SearchKeyword> list = searchKeywordRepository.findAllByOrderBySearchCountDescKeywordAsc(PageRequest.of(0, limit));
        return list.stream().map(k -> new HotSearchDto(k.getKeyword(), k.getSearchCount())).toList();
    }
}
